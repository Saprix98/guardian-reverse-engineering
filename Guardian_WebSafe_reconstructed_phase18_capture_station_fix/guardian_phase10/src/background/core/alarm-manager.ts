export type AlarmHandler = (alarm: chrome.alarms.Alarm) => Promise<void> | void;

export class AlarmManager {
  private readonly handlers = new Map<string, AlarmHandler>();

  register(name: string, handler: AlarmHandler): void {
    this.handlers.set(name, handler);
  }

  createPeriodic(name: string, periodInMinutes: number): void {
    chrome.alarms.create(name, { periodInMinutes });
  }

  start(): void {
    chrome.alarms.onAlarm.addListener(alarm => {
      const handler = this.handlers.get(alarm.name);
      if (handler) void handler(alarm);
    });
  }
}
