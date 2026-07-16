export class RootGuardian {
  private htmlObserver?: MutationObserver;
  private bodyObserver?: MutationObserver;
  private pollTimer?: number;

  constructor(
    private readonly rootId: string,
    private readonly mount: (root: HTMLElement) => void,
  ) {}

  start(): void {
    this.ensureMounted();
    this.htmlObserver = new MutationObserver(() => {
      this.observeBody();
      this.ensureMounted();
    });
    this.htmlObserver.observe(document.documentElement, { childList: true });
    this.observeBody();
    this.pollTimer = window.setInterval(() => this.ensureMounted(), 1000);
  }

  stop(): void {
    this.htmlObserver?.disconnect();
    this.bodyObserver?.disconnect();
    if (this.pollTimer !== undefined) window.clearInterval(this.pollTimer);
  }

  private observeBody(): void {
    this.bodyObserver?.disconnect();
    if (!document.body) return;
    this.bodyObserver = new MutationObserver(() => this.ensureMounted());
    this.bodyObserver.observe(document.body, { childList: true });
  }

  private ensureMounted(): void {
    if (!document.body) return;
    let root = document.getElementById(this.rootId) as HTMLElement | null;
    if (!root) {
      root = document.createElement('sup');
      root.id = this.rootId;
      root.hidden = true;
      document.body.prepend(root);
    }
    this.mount(root);
  }
}
