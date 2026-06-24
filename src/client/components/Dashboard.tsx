/**
 * Dashboard — metrics and reporting view with charts.
 * @module components/Dashboard
 */
import React, { useEffect, useState } from 'react';
import { Box, Flex, Text, Card } from '@radix-ui/themes';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import type { DashboardStats, VelocityDataPoint, AssigneeDistribution, StatusDistribution } from '../../shared/types';
import * as api from '../api';

const STATUS_LABELS: Record<string, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  review: 'Review',
  done: 'Done',
};

const CHART_COLORS = ['#6E56CF', '#E5484D', '#46A758', '#0091FF', '#F76B15', '#AB4ABA'];

interface StatCardProps {
  label: string;
  value: number;
  color?: string;
}

function StatCard({ label, value, color }: StatCardProps): React.ReactElement {
  return (
    <Card style={{ flex: 1, minWidth: 130 }}>
      <Flex direction="column" gap="1" p="2">
        <Text size="1" color="gray">{label}</Text>
        <Text size="6" weight="bold" style={{ color: color ?? 'var(--gray-12)' }}>
          {value}
        </Text>
      </Flex>
    </Card>
  );
}

export function Dashboard(): React.ReactElement {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [velocity, setVelocity] = useState<VelocityDataPoint[]>([]);
  const [assigneeDist, setAssigneeDist] = useState<AssigneeDistribution[]>([]);
  const [statusDist, setStatusDist] = useState<StatusDistribution[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.fetchDashboardStats(),
      api.fetchVelocity(),
      api.fetchAssigneeDistribution(),
      api.fetchStatusDistribution(),
    ]).then(([s, v, a, sd]) => {
      setStats(s);
      setVelocity(v);
      setAssigneeDist(a);
      setStatusDist(sd);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <Flex align="center" justify="center" style={{ height: 200 }}>
        <Text color="gray">Loading dashboard…</Text>
      </Flex>
    );
  }

  const statusChartData = statusDist.map((d) => ({
    name: STATUS_LABELS[d.status] ?? d.status,
    count: d.count,
  }));

  return (
    <Flex direction="column" gap="5">
      <Text size="5" weight="bold">Dashboard</Text>

      {/* Stats row */}
      {stats && (
        <Flex gap="3" wrap="wrap">
          <StatCard label="Total Tasks" value={stats.totalTasks} />
          <StatCard label="Open Tasks" value={stats.openTasks} color="var(--blue-10)" />
          <StatCard label="In Progress" value={stats.inProgressTasks} color="var(--orange-10)" />
          <StatCard label="Completed" value={stats.completedTasks} color="var(--green-10)" />
          <StatCard label="Team Members" value={stats.totalMembers} />
          <StatCard label="Active Sprints" value={stats.activeSprints} color="var(--purple-10)" />
        </Flex>
      )}

      {/* Charts */}
      <Flex gap="4" wrap="wrap">
        {/* Velocity chart */}
        <Box style={{ flex: '2 1 400px' }}>
          <Text size="3" weight="medium" mb="2" style={{ display: 'block' }}>
            Sprint Velocity
          </Text>
          {velocity.length === 0 ? (
            <Text size="2" color="gray">No sprint data yet. Create sprints and assign tasks.</Text>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={velocity} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--gray-a5)" />
                <XAxis dataKey="sprint_name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="total" name="Total" fill="var(--gray-a8)" radius={[3, 3, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill="#46A758" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Box>

        {/* Status distribution */}
        <Box style={{ flex: '1 1 220px' }}>
          <Text size="3" weight="medium" mb="2" style={{ display: 'block' }}>
            Tasks by Status
          </Text>
          {statusChartData.length === 0 ? (
            <Text size="2" color="gray">No tasks yet.</Text>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={statusChartData}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ name, count }) => `${name}: ${count}`}
                  labelLine={false}
                >
                  {statusChartData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Box>
      </Flex>

      {/* Assignee distribution */}
      <Box>
        <Text size="3" weight="medium" mb="2" style={{ display: 'block' }}>
          Work Distribution by Assignee
        </Text>
        {assigneeDist.length === 0 ? (
          <Text size="2" color="gray">No members yet.</Text>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart
              data={assigneeDist}
              layout="vertical"
              margin={{ top: 4, right: 24, left: 80, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--gray-a5)" />
              <XAxis type="number" tick={{ fontSize: 12 }} allowDecimals={false} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 12 }} width={80} />
              <Tooltip />
              <Bar dataKey="count" name="Tasks" radius={[0, 3, 3, 0]}>
                {assigneeDist.map((entry, i) => (
                  <Cell key={i} fill={entry.color ?? CHART_COLORS[i % CHART_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </Box>
    </Flex>
  );
}
