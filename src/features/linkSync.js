import { useEffect, useRef } from "react";

// Goals dragged into schedule blocks stay linked to the copy in the block
// through { source, sourceId }. A change to either one (checked state or
// text) is broadcast so the other copies follow.
const CHANGE_EVENT = "linked-item-changed";
// Fired when a dragged item lands in a block (to-dos leave their list).
const DROP_EVENT = "linked-item-dropped";
// Fired with a list of task texts that should go back to the to-do list.
const RETURN_EVENT = "tasks-returned";

function useWindowEvent(name, handler) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    function listener(e) {
      handlerRef.current(e.detail);
    }
    window.addEventListener(name, listener);
    return () => window.removeEventListener(name, listener);
  }, [name]);
}

// patch is { done } and/or { text }
export function broadcastChange(source, sourceId, patch) {
  if (!source || sourceId == null) return;
  window.dispatchEvent(
    new CustomEvent(CHANGE_EVENT, { detail: { source, sourceId, patch } })
  );
}

export function useLinkSync(handler) {
  useWindowEvent(CHANGE_EVENT, handler);
}

export function broadcastDropped(item) {
  window.dispatchEvent(new CustomEvent(DROP_EVENT, { detail: item }));
}

export function useDropSync(handler) {
  useWindowEvent(DROP_EVENT, handler);
}

export function broadcastReturned(texts) {
  window.dispatchEvent(new CustomEvent(RETURN_EVENT, { detail: texts }));
}

export function useReturnSync(handler) {
  useWindowEvent(RETURN_EVENT, handler);
}

// Fired when saved data was replaced from outside (Chrome sync, or another tab),
// so each section reads it again.
const DATA_EVENT = "saved-data-replaced";

export function broadcastDataReplaced() {
  window.dispatchEvent(new CustomEvent(DATA_EVENT));
}

export function useDataReplaced(handler) {
  useWindowEvent(DATA_EVENT, handler);
}
