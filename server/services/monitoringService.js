import { env } from '../config/env.js';
import { HealthCheck } from '../models/HealthCheck.js';
import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { ApiError } from '../utils/ApiError.js';
import { ACTIVE_INCIDENT_STATUSES } from '../utils/constants.js';
import { probe } from '../utils/probe.js';
import { getService } from './catalogService.js';
import { createIncident, updateIncident } from './incidentService.js';

const TICK_MS = 5_000;
const PROBE_TIMEOUT_MS = 8_000;
const CLAIM_MS = 20_000;
const MAX_CHECKS_PER_TICK = 20;
const FAILURES_BEFORE_INCIDENT = 2;
const DAY_IN_MS = 24 * 60 * 60 * 1000;
const CHART_CHECKS = 60;
const HISTORY_CHECKS = 30;
const OVERVIEW_SERVICES = 6;

const monitorActor = (service) => ({ id: service.owner, name: 'Monitor' });

async function claimService(service) {
  const now = Date.now();
  return Service.findOneAndUpdate(
    {
      _id: service.id,
      monitorUrl: service.monitorUrl,
      $or: [{ checkingUntil: null }, { checkingUntil: { $lt: new Date(now) } }],
    },
    {
      checkingUntil: new Date(now + CLAIM_MS),
      nextCheckAt: new Date(now + service.checkIntervalSeconds * 1000),
    },
    { returnDocument: 'after', timestamps: false },
  );
}

async function saveResult(service, result) {
  const { failingSince, failedChecks } = service;
  const updated = await Service.findOneAndUpdate(
    { _id: service.id, monitorUrl: service.monitorUrl },
    {
      lastCheck: result,
      checkingUntil: null,
      failingSince: result.healthy ? null : (failingSince ?? result.checkedAt),
      failedChecks: result.healthy ? 0 : failedChecks + 1,
    },
    { returnDocument: 'after', timestamps: false },
  );
  if (updated) await HealthCheck.create({ ...result, owner: service.owner, service: service.id });
  return updated;
}

async function reportOutage(service) {
  const alreadyReported = await Incident.exists({
    service: service.id,
    source: 'monitor',
    $or: [
      { createdAt: { $gte: service.failingSince } },
      { status: { $in: ACTIVE_INCIDENT_STATUSES } },
    ],
  });
  if (alreadyReported) return;

  await createIncident(
    {
      title: `${service.name} is not responding`,
      description: `${service.failedChecks} checks in a row failed for ${service.monitorUrl}. Last result: ${service.lastCheck.error}.`,
      severity: 'Critical',
      service: service.id,
      source: 'monitor',
    },
    monitorActor(service),
  );
}

async function resolveOutage(service) {
  const incidents = await Incident.find({
    service: service.id,
    source: 'monitor',
    status: { $in: ACTIVE_INCIDENT_STATUSES },
  });
  for (const incident of incidents) {
    await updateIncident(incident.id, { status: 'Resolved' }, monitorActor(service));
  }
}

async function checkService(service) {
  const claimed = await claimService(service);
  if (!claimed) return null;

  const checkedAt = new Date();
  const result = await probe(claimed.monitorUrl, {
    allowPrivate: env.ALLOW_PRIVATE_MONITORS,
    timeoutMs: PROBE_TIMEOUT_MS,
  });
  const updated = await saveResult(claimed, { ...result, checkedAt });
  if (!updated) return null;

  if (result.healthy) await resolveOutage(updated);
  else if (updated.failedChecks >= FAILURES_BEFORE_INCIDENT) await reportOutage(updated);
  return updated.lastCheck;
}

export async function runDueChecks() {
  const due = await Service.find({ monitorUrl: { $ne: '' }, nextCheckAt: { $lte: new Date() } })
    .sort({ nextCheckAt: 1 })
    .limit(MAX_CHECKS_PER_TICK);
  const results = await Promise.allSettled(due.map(checkService));
  for (const { status, reason } of results) {
    if (status === 'rejected') console.error('Health check failed to run:', reason);
  }
}

export function startMonitor() {
  let timer;
  let stopped = false;

  async function tick() {
    try {
      await runDueChecks();
    } catch (error) {
      console.error('Monitoring paused:', error.message);
    }
    if (!stopped) timer = setTimeout(tick, TICK_MS);
  }

  tick();
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}

export async function checkServiceNow(id, actor) {
  const service = await getService(id, actor);
  if (!service.monitorUrl) {
    throw new ApiError(409, 'NOT_MONITORED', 'Add a web address to this service first');
  }
  const result = await checkService(service);
  if (!result) throw new ApiError(409, 'CHECK_RUNNING', 'A check is already running. Try again shortly');
  return result;
}

async function summarizeLastDay(filter) {
  const since = new Date(Date.now() - DAY_IN_MS);
  const [row] = await HealthCheck.aggregate([
    { $match: { ...filter, checkedAt: { $gte: since } } },
    {
      $group: {
        _id: null,
        checks: { $sum: 1 },
        healthy: { $sum: { $cond: ['$healthy', 1, 0] } },
        averageMs: { $avg: { $cond: ['$healthy', '$responseMs', null] } },
      },
    },
  ]);
  if (!row) return { checks: 0, uptimePercent: null, averageMs: null };
  return {
    checks: row.checks,
    uptimePercent: Math.floor((row.healthy / row.checks) * 1000) / 10,
    averageMs: row.averageMs === null ? null : Math.round(row.averageMs),
  };
}

async function findLatestChecks(serviceId, count) {
  const newestFirst = await HealthCheck.find({ service: serviceId })
    .sort({ checkedAt: -1 })
    .limit(count);
  return newestFirst.reverse();
}

export async function getServiceChecks(id, actor) {
  const service = await getService(id, actor);
  const [lastDay, checks] = await Promise.all([
    summarizeLastDay({ service: service._id }),
    findLatestChecks(service.id, CHART_CHECKS),
  ]);
  return { lastDay, checks };
}

export async function getMonitoringOverview(owner) {
  const filter = { owner, monitorUrl: { $ne: '' } };
  const [monitored, lastDay, services] = await Promise.all([
    Service.countDocuments(filter),
    summarizeLastDay({ owner }),
    Service.find(filter).sort({ failingSince: -1, createdAt: -1 }).limit(OVERVIEW_SERVICES),
  ]);
  const histories = await Promise.all(
    services.map((service) => findLatestChecks(service.id, HISTORY_CHECKS)),
  );
  return {
    monitored,
    lastDay,
    services: services.map(({ id, name, environment, monitorUrl, lastCheck }, index) => ({
      id,
      name,
      environment,
      monitorUrl,
      lastCheck,
      history: histories[index].map(({ healthy, checkedAt }) => ({ healthy, checkedAt })),
    })),
  };
}
