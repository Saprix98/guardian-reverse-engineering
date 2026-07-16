const PATCH_SENTINEL = '__SUP_SHADOW_PATCH__';

type GuardianWindow = Window & {
  __SUP_SHADOW_PATCH__?: boolean;
  __SUP_SHADOWS__?: WeakMap<Element, ShadowRoot>;
};

/** Returns whether the MAIN-world Shadow DOM patch has been installed. */
export function isShadowDomBridgeInstalled(): boolean {
  return Boolean((window as GuardianWindow)[PATCH_SENTINEL]);
}

export function queryAllIncludingShadowRoots(
  selector: string,
  start: Document | ShadowRoot = document,
): Element[] {
  const results: Element[] = [];
  const visited = new Set<Document | ShadowRoot>();
  const guardianWindow = window as GuardianWindow;

  const visit = (root: Document | ShadowRoot): void => {
    if (visited.has(root)) return;
    visited.add(root);

    try {
      results.push(...Array.from(root.querySelectorAll(selector)));
    } catch {
      return;
    }

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
    let node = walker.nextNode();
    while (node) {
      if (node instanceof Element) {
        const shadowRoot = node.shadowRoot ?? guardianWindow.__SUP_SHADOWS__?.get(node);
        if (shadowRoot) visit(shadowRoot);
      }
      node = walker.nextNode();
    }
  };

  visit(start);
  return results;
}
