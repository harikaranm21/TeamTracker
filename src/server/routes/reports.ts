/**
 * Reporting/metrics API routes for TeamTracker dashboard.
 * @module server/routes/reports
 */
import { Router } from 'express';
import * as ReportStore from '../storage/reports';

const router = Router();

router.get('/stats', (_req, res) => {
  res.json(ReportStore.getDashboardStats());
});

router.get('/velocity', (_req, res) => {
  res.json(ReportStore.getVelocityData());
});

router.get('/assignee-distribution', (_req, res) => {
  res.json(ReportStore.getAssigneeDistribution());
});

router.get('/status-distribution', (_req, res) => {
  res.json(ReportStore.getStatusDistribution());
});

export default router;
