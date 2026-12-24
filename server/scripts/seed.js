import bcrypt from 'bcrypt';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { env } from '../config/env.js';
import { Activity } from '../models/Activity.js';
import { Deployment } from '../models/Deployment.js';
import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { User } from '../models/User.js';
import { impactOf } from '../services/serviceHealth.js';
import * as demo from './seedData.js';

const OLDEST_RECORD_DAYS = 30;
const DEPLOYMENT_MINUTES = 6;
const FIRST_CHECK_DELAY_MS = 10_000;
const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

async function assertDemoAccountIsNew() {
  if (await User.exists({ email: demo.demoUser.email })) {
    throw new Error('The demo account already exists in this database.');
  }
}

async function seed() {
  const { password, ...profile } = demo.demoUser;
  const user = await User.create({ ...profile, passwordHash: await bcrypt.hash(password, 12) });

  const activities = [];
  const logActivity = (action, entity, entityName, message, createdAt) =>
    activities.push({
      action,
      entityType: action.split('.')[0],
      entityId: entity.id,
      entityName,
      owner: user.id,
      actorName: user.name,
      message,
      createdAt,
    });

  const demoServices = [
    ...demo.services,
    ...demo.monitoredServices({
      apiUrl: `http://localhost:${env.PORT}/api/health`,
      webUrl: env.CLIENT_ORIGIN,
    }),
  ];
  const services = await Service.create(
    demoServices.map((service, index) => {
      const active = demo.incidents
        .filter(([serviceIndex, , , , resolved]) => serviceIndex === index && resolved === null)
        .map(([, , severity]) => ({ severity }));
      return {
        ...service,
        status: impactOf(active),
        owner: user.id,
        nextCheckAt: service.monitorUrl ? new Date(Date.now() + FIRST_CHECK_DELAY_MS) : null,
        createdAt: daysAgo(OLDEST_RECORD_DAYS - index),
      };
    }),
    { ordered: true },
  );
  for (const service of services) {
    const message = `Added ${service.name} to ${service.environment}`;
    logActivity('service.created', service, service.name, message, service.createdAt);
  }

  for (const [index, title, severity, reported, resolved, description] of demo.incidents) {
    const incident = await Incident.create({
      title,
      description,
      severity,
      status: resolved === null ? 'Investigating' : 'Resolved',
      service: services[index].id,
      serviceName: services[index].name,
      owner: user.id,
      createdAt: daysAgo(reported),
      resolvedAt: resolved === null ? null : daysAgo(resolved),
    });
    const message = `Reported "${title}" (${severity}) on ${services[index].name}`;
    logActivity('incident.created', incident, title, message, incident.createdAt);
    if (resolved !== null) {
      logActivity('incident.resolved', incident, title, `Resolved "${title}"`, incident.resolvedAt);
    }
  }

  for (const [index, version, status, started, notes] of demo.deployments) {
    const { id, name, environment } = services[index];
    const createdAt = daysAgo(started);
    const deployment = await Deployment.create({
      service: id,
      serviceName: name,
      version,
      environment,
      status,
      notes,
      owner: user.id,
      createdAt,
      completedAt:
        status === 'In Progress' ? null : new Date(createdAt.getTime() + DEPLOYMENT_MINUTES * 60_000),
    });
    const message = `Started deploying ${name} ${version} to ${environment}`;
    logActivity('deployment.created', deployment, `${name} ${version}`, message, createdAt);
  }

  await Activity.create(activities, { ordered: true });
  console.log(
    `Added ${services.length} services, ${demo.incidents.length} incidents and ${demo.deployments.length} deployments.`,
  );
  console.log(`Sign in as ${demo.demoUser.email}. The password is in scripts/seedData.js.`);
}

try {
  if (env.NODE_ENV === 'production') throw new Error('Demo data cannot be added in production.');
  await connectDatabase(env.MONGODB_URI);
  await assertDemoAccountIsNew();
  await seed();
} catch (error) {
  console.error(`Seeding failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
