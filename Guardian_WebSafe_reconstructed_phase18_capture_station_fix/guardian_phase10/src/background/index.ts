import { GuardianBackgroundApplication } from './service-worker.js';

const application = new GuardianBackgroundApplication();
void application.start().catch(error => {
  console.error('[Guardian] Background startup failed', error);
});
