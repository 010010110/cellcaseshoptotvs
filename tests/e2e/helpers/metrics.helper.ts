export const metricValue = (metricsText: string, metricName: string): number => {
  const lines = metricsText.split('\n');

  return lines
    .filter((line) => line.startsWith(metricName))
    .reduce((sum, line) => {
      const value = Number(line.trim().split(' ').at(-1));
      return Number.isFinite(value) ? sum + value : sum;
    }, 0);
};
