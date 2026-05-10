const cron = require('node-cron');
const { computeAndUpdateBreaches } = require('./slaEngine');

const startCronJobs = () => {
  // Run SLA breach check every 2 minutes
  cron.schedule('*/2 * * * *', async () => {
    console.log('[Cron] Running SLA breach check...');
    await computeAndUpdateBreaches();
    console.log('[Cron] SLA breach check complete');
  });

  console.log('[Cron] SLA breach monitoring started (every 2 minutes)');
};

module.exports = { startCronJobs };
