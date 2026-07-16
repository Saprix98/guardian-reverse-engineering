import type { CommandData, SiteDefinition } from '../../commands/command-types.js';
import { queryAllIncludingShadowRoots } from '../dom/shadow-dom-bridge.js';

export interface ContentInjectionState {
  site: SiteDefinition | null;
  stationInjections: CommandData[];
}

export class InjectionRuntime {
  private state: ContentInjectionState = { site: null, stationInjections: [] };
  private observer?: MutationObserver;

  initialize(state: ContentInjectionState): void {
    this.state = state;
    this.rescan();
    this.observer?.disconnect();
    this.observer = new MutationObserver(() => this.rescan());
    this.observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true });
  }

  updateStationInjection(stationInjection: CommandData): void {
    const index = this.state.stationInjections.findIndex(item =>
      stationInjection.id ? item.id === stationInjection.id : item.injectionId === stationInjection.injectionId,
    );
    if (index >= 0) this.state.stationInjections[index] = stationInjection;
    else this.state.stationInjections.push(stationInjection);
    this.rescan();
  }

  deleteStationInjection(stationInjectionId: string): void {
    this.state.stationInjections = this.state.stationInjections.filter(item =>
      item.id !== stationInjectionId && item.injectionId !== stationInjectionId,
    );
    document.querySelectorAll(`[data-sup-id="${CSS.escape(stationInjectionId)}"]`).forEach(node => node.remove());
  }

  routeChanged(): void {
    document.querySelectorAll('[data-sup-id]').forEach(node => node.remove());
    this.rescan();
  }

  stop(): void { this.observer?.disconnect(); }

  private rescan(): void {
    const definitions = this.state.site?.injections ?? [];
    for (const stationInjection of this.state.stationInjections) {
      const injectionId = String(stationInjection.injectionId ?? stationInjection.id ?? '');
      if (!injectionId) continue;
      const definition = definitions.find(item => item.id === injectionId);
      if (!definition) continue;
      for (const action of definition.actions ?? []) {
        const selector = typeof action.selector === 'string' ? action.selector : undefined;
        if (!selector) continue;
        const targets = queryAllIncludingShadowRoots(selector);
        for (const target of targets) this.markTarget(target, injectionId);
      }
    }
  }

  private markTarget(target: Element, injectionId: string): void {
    if (target.closest(`[data-sup-id="${CSS.escape(injectionId)}"]`)) return;
    const wrapper = document.createElement('sup-elem-v2');
    wrapper.dataset.supId = injectionId;
    wrapper.style.display = 'contents';
    target.parentNode?.insertBefore(wrapper, target);
    wrapper.appendChild(target);
  }
}
