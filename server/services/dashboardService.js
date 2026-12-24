import { Activity } from '../models/Activity.js';
import { Deployment } from '../models/Deployment.js';
import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { DEPLOYMENT_STATUSES, INCIDENT_STATUSES, SERVICE_STATUSES } from '../utils/constants.js';
import { beforeLastDays, lastDays } from '../utils/dates.js';
import { getMonitoringOverview } from './monitoringService.js';

const RECENT_ACTIVITY_COUNT = 8;

async function countByStatus(model, statuses, owner) {
  const rows = await model.aggregate([
    { $match: { owner } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);
  const counts = Object.fromEntries(statuses.map((status) => [status, 0]));
  for (const row of rows) counts[row._id] = row.count;
  return counts;
}

function countByDay(model, dateField, { owner, since, timezone }) {
  return model.aggregate([
    { $match: { owner, [dateField]: { $gte: since } } },
    {
      $group: {
        _id: {
          day: { $dateToString: { date: `$${dateField}`, format: '%Y-%m-%d', timezone } },
          status: '$status',
        },
        count: { $sum: 1 },
      },
    },
  ]);
}

function countOn(rows, day, status) {
  return rows
    .filter((row) => row._id.day === day && (!status || row._id.status === status))
    .reduce((total, row) => total + row.count, 0);
}

async function getAverageResolutionMs(owner) {
  const [row] = await Incident.aggregate([
    { $match: { owner, status: 'Resolved' } },
    { $group: { _id: null, average: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } } } },
  ]);
  return row?.average ?? null;
}

const sum = (counts) => Object.values(counts).reduce((total, count) => total + count, 0);

export async function getDashboard({ days, timezone }, { _id: owner }) {
  const range = { owner, since: beforeLastDays(days), timezone };
  const [
    services,
    incidents,
    deployments,
    averageResolutionMs,
    reported,
    resolved,
    deployed,
    recentActivity,
    monitoring,
  ] = await Promise.all([
    countByStatus(Service, SERVICE_STATUSES, owner),
    countByStatus(Incident, INCIDENT_STATUSES, owner),
    countByStatus(Deployment, DEPLOYMENT_STATUSES, owner),
    getAverageResolutionMs(owner),
    countByDay(Incident, 'createdAt', range),
    countByDay(Incident, 'resolvedAt', range),
    countByDay(Deployment, 'createdAt', range),
    Activity.find({ owner }).sort({ createdAt: -1, _id: -1 }).limit(RECENT_ACTIVITY_COUNT),
    getMonitoringOverview(owner),
  ]);

  const calendar = lastDays(days, timezone);
  return {
    services: { total: sum(services), byStatus: services },
    incidents: {
      active: incidents.Open + incidents.Investigating,
      resolved: incidents.Resolved,
      byStatus: incidents,
      averageResolutionMs,
    },
    deployments: { total: sum(deployments), byStatus: deployments },
    incidentTrend: calendar.map((date) => ({
      date,
      reported: countOn(reported, date),
      resolved: countOn(resolved, date),
    })),
    deploymentTrend: calendar.map((date) => ({
      date,
      successful: countOn(deployed, date, 'Successful'),
      failed: countOn(deployed, date, 'Failed'),
      inProgress: countOn(deployed, date, 'In Progress'),
    })),
    recentActivity,
    monitoring,
  };
}
