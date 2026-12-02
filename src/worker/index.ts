import { readRoster } from '../lib/club';
import { closeMonthlyMmr } from '../lib/monthly-mmr';
import { app } from './app';
import { sendAdventReminders, sendDailyReminders } from './reminders';

export default {
  fetch: app.fetch,
  scheduled(controller, env, context) {
    if (controller.cron === '0 8 * 12 *') {
      context.waitUntil(sendAdventReminders(env, controller.scheduledTime));
      return;
    }
    // Closes the monthly MMR standings and creates the drink debts once a month has ended,
    // without anyone opening the app. Closing twice changes nothing.
    context.waitUntil(readRoster(env.DB).then((roster) => closeMonthlyMmr(env.DB, roster)));
    // Sends the daily reminders whose hour has come.
    context.waitUntil(sendDailyReminders(env, controller.scheduledTime));
  },
} satisfies ExportedHandler<Env>;
