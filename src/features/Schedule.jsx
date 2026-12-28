import styled from "styled-components";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NARROW, STACKED } from "./breakpoints";
import BlockEditor from "./BlockEditor";
import {
  broadcastDropped,
  broadcastReturned,
  useDataReplaced,
  useDropSync,
  useLinkSync,
} from "./linkSync";
import {
  COLORS_MIGRATED_KEY,
  DAY_END,
  DAY_START,
  DEFAULT_COLOR,
  END_HOUR,
  HOUR_HEIGHT,
  PX_PER_MIN,
  SNAP,
  START_HOUR,
  clamp,
  formatRange,
  formatTime,
  hasTodoDrag,
  isDark,
  isDragFromBlock,
  layoutEvents,
  loadEvents,
  unfinishedTasks,
  nowMinutes,
  readDroppedTodo,
  snapDown,
  taskFromItem,
  snapRound,
  toPx,
} from "./scheduleUtils";

const GUTTER = 58; // width of the hour label column
const GRID_HEIGHT = (END_HOUR - START_HOUR) * HOUR_HEIGHT;
const DRAG_THRESHOLD = 4; // px the mouse must move before a drag counts

// ---- styles ----
const Column = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 0;

  ${STACKED} {
    height: max(360px, calc(100vh - 170px));
  }
`;

const Header = styled.div`
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px var(--side) 8px;
`;

const Label = styled.span`
  font-size: 12px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #161616;
  font-weight: 600;
`;

const Hint = styled.span`
  font-size: 12px;
  color: #b0b0b0;

  ${NARROW} {
    display: none;
  }
`;

const Scroller = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  /* keeps the scrollbar clear of the side tab, which overlaps the card a little */
  margin-right: 5px;
  padding: 10px calc(var(--side) - 5px) 16px var(--side);
`;

const Grid = styled.div`
  position: relative;
  user-select: none;
`;

const HourLabel = styled.div`
  position: absolute;
  left: 0;
  width: ${GUTTER - 10}px;
  transform: translateY(-50%);
  font-size: 11.5px;
  color: #a8a8a8;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.02em;
  white-space: nowrap;
  text-align: right;
`;

const Track = styled.div`
  position: absolute;
  top: 0;
  bottom: 0;
  left: ${GUTTER}px;
  right: 0;
  border-left: 1px solid #f1f1f1;
`;

const Line = styled.div`
  position: absolute;
  left: 0;
  right: 0;
  height: 0;
  border-top: 1px ${(p) => (p.$half ? "dashed #f4f4f4" : "solid #efefef")};
  pointer-events: none;
`;

const Block = styled.div`
  position: absolute;
  box-sizing: border-box;
  border-radius: 6px;
  background: ${(p) => p.$color};
  padding: ${(p) => (p.$compact ? "0 9px" : "5px 9px")};
  overflow: hidden;
  cursor: pointer;
  display: flex;
  flex-direction: ${(p) => (p.$compact ? "row" : "column")};
  align-items: ${(p) => (p.$compact ? "center" : "stretch")};
  gap: ${(p) => (p.$compact ? "6px" : "1px")};
  box-shadow: ${(p) =>
    p.$active
      ? "0 0 0 1.5px #1f1f1f"
      : p.$dropping
        ? "0 0 0 2px #8f8f8f"
        : "inset 0 0 0 1px rgba(0, 0, 0, 0.035)"};
  z-index: ${(p) => (p.$active || p.$dropping ? 3 : 2)};
  transition: box-shadow 0.12s ease;

  ${(p) => p.$dark && "&& span, && li, && li::before { color: #fff; }"}
`;

const BlockHead = styled.div`
  display: flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
`;

const BlockTitle = styled.span`
  font-size: 13px;
  font-weight: 500;
  color: #161616;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.3;
`;

const BlockTime = styled.span`
  font-size: 11px;
  color: #747474;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  line-height: 1.3;
`;

const Progress = styled.span`
  margin-left: auto;
  flex: none;
  font-size: 10.5px;
  color: #747474;
  font-variant-numeric: tabular-nums;
`;

const TaskPreview = styled.ul`
  list-style: none;
  margin-top: 3px;
  display: flex;
  flex-direction: column;
  gap: 1px;
`;

const TaskPreviewItem = styled.li`
  font-size: 12px;
  line-height: 1.35;
  color: #3a3a3a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-decoration: ${(p) => (p.$done ? "line-through" : "none")};
  opacity: ${(p) => (p.$done ? 0.45 : 1)};

  &::before {
    content: "•";
    margin-right: 6px;
    color: #8a8a8a;
  }
`;

const ResizeHandle = styled.div`
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 7px;
  cursor: ns-resize;
`;

const Draft = styled.div`
  position: absolute;
  left: 2px;
  right: 2px;
  border-radius: 6px;
  border: 1.5px dashed #1f1f1f;
  background: rgba(31, 31, 31, 0.035);
  padding: 2px 8px;
  font-size: 11px;
  color: #444;
  pointer-events: none;
  z-index: 4;
  font-variant-numeric: tabular-nums;
`;

const NowLine = styled.div`
  position: absolute;
  left: ${GUTTER - 4}px;
  right: 0;
  height: 0;
  border-top: 1.5px solid #d9604c;
  pointer-events: none;
  z-index: 5;

  &::before {
    content: "";
    position: absolute;
    left: -4px;
    top: -5px;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #d9604c;
  }
`;

const NowLabel = styled.div`
  position: absolute;
  left: 0;
  width: ${GUTTER - 10}px;
  transform: translateY(-50%);
  text-align: right;
  font-size: 11px;
  font-weight: 600;
  color: #d9604c;
  font-variant-numeric: tabular-nums;
  background: #fff;
  z-index: 5;
  pointer-events: none;
`;

const ClearButton = styled.button`
  flex: none;
  border: none;
  background: transparent;
  cursor: pointer;
  font-size: 13px;
  color: #a0a0a0;
  padding: 0 var(--side) 12px;
  align-self: flex-start;
`;

// ---- component ----
function Schedule() {
  const [events, setEvents] = useState(loadEvents);
  const [editingId, setEditingId] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [draft, setDraft] = useState(null); // { start, end } while drag-creating
  const [dropTarget, setDropTarget] = useState(null);
  const [now, setNow] = useState(nowMinutes);

  const scrollRef = useRef(null);
  const trackRef = useRef(null);
  const dragRef = useRef(null);

  // persist
  useEffect(() => {
    localStorage.setItem("scheduleEvents", JSON.stringify(events));
    localStorage.setItem(COLORS_MIGRATED_KEY, "1");
    localStorage.removeItem("schedule");
    localStorage.removeItem("scheduleColors");
  }, [events]);

  useDataReplaced(() => setEvents(loadEvents()));

  // tick the "now" line
  useEffect(() => {
    // tick once a minute, lined up with the start of each minute
    let interval;
    const tick = () => setNow(nowMinutes());
    const timeout = setTimeout(() => {
      tick();
      interval = setInterval(tick, 60 * 1000);
    }, 60 * 1000 - (Date.now() % (60 * 1000)));
    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
    };
  }, []);

  // scroll so the current time is in view on load
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const target = toPx(clamp(nowMinutes(), DAY_START, DAY_END)) - HOUR_HEIGHT * 1.5;
    el.scrollTop = Math.max(0, target);
  }, []);

  function minuteAt(clientY) {
    const rect = trackRef.current.getBoundingClientRect();
    return DAY_START + (clientY - rect.top) / PX_PER_MIN;
  }

  const updateEvent = useCallback((id, patch) => {
    setEvents((evs) => evs.map((ev) => (ev.id === id ? { ...ev, ...patch } : ev)));
  }, []);

  const closeEditor = useCallback(() => setEditingId(null), []);

  function deleteEvent(id) {
    broadcastReturned(unfinishedTasks(events.filter((ev) => ev.id === id)));
    setEvents((evs) => evs.filter((ev) => ev.id !== id));
    setEditingId(null);
  }

  function addItemToEvent(id, item) {
    setEvents((evs) =>
      evs.map((ev) =>
        ev.id === id ? { ...ev, tasks: [...(ev.tasks || []), taskFromItem(item)] } : ev
      )
    );
    broadcastDropped(item);
  }

  // a task dragged out of a block (to the to-do list or another block) leaves it
  useDropSync((item) => {
    if (item.source !== "block") return;
    setEvents((evs) =>
      evs.map((ev) =>
        ev.id === item.sourceId
          ? { ...ev, tasks: (ev.tasks || []).filter((t) => t.id !== item.taskId) }
          : ev
      )
    );
  });

  // keep linked tasks in step with their to-do / goal (in every block)
  useLinkSync(({ source, sourceId, patch }) => {
    setEvents((evs) =>
      evs.map((ev) =>
        (ev.tasks || []).some((t) => t.source === source && t.sourceId === sourceId)
          ? {
              ...ev,
              tasks: ev.tasks.map((t) =>
                t.source === source && t.sourceId === sourceId ? { ...t, ...patch } : t
              ),
            }
          : ev
      )
    );
  });

  // mouse drag handling (create / move / resize)
  useEffect(() => {
    if (!dragging) return;

    function onMove(e) {
      const d = dragRef.current;
      if (!d.moved && Math.abs(e.clientY - d.startY) < DRAG_THRESHOLD) return;
      d.moved = true;
      const m = minuteAt(e.clientY);

      if (d.type === "create") {
        const cur = clamp(snapDown(m), DAY_START, DAY_END - SNAP);
        d.draft = {
          start: Math.min(d.anchor, cur),
          end: Math.max(d.anchor, cur) + SNAP,
        };
        setDraft(d.draft);
      } else if (d.type === "move") {
        const len = d.origEnd - d.origStart;
        const start = clamp(d.origStart + snapRound(m - d.grab), DAY_START, DAY_END - len);
        updateEvent(d.id, { start, end: start + len });
      } else if (d.type === "resize") {
        const end = clamp(snapRound(m), d.origStart + SNAP, DAY_END);
        updateEvent(d.id, { end });
      }
    }

    function onUp() {
      const d = dragRef.current;
      if (d.type === "create") {
        // a plain click on empty space does nothing; only a drag creates a block
        if (d.moved && d.draft) {
          const ev = {
            id: Date.now(),
            ...d.draft,
            title: "",
            notes: "",
            tasks: [],
            color: DEFAULT_COLOR,
          };
          setEvents((evs) => [...evs, ev]);
          setEditingId(ev.id);
        }
        setDraft(null);
      } else if (!d.moved) {
        setEditingId(d.id);
      }
      dragRef.current = null;
      setDragging(false);
    }

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [dragging, updateEvent]);

  function handleTrackDown(e) {
    if (e.button !== 0 || e.target !== e.currentTarget) return;
    e.preventDefault();
    const anchor = clamp(snapDown(minuteAt(e.clientY)), DAY_START, DAY_END - SNAP);
    dragRef.current = { type: "create", anchor, startY: e.clientY, moved: false, draft: null };
    setDragging(true);
  }

  function handleBlockDown(e, ev, type) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    dragRef.current = {
      type,
      id: ev.id,
      startY: e.clientY,
      grab: minuteAt(e.clientY),
      origStart: ev.start,
      origEnd: ev.end,
      moved: false,
    };
    setDragging(true);
  }

  function handleClearAll() {
    broadcastReturned(unfinishedTasks(events));
    setEvents([]);
    setEditingId(null);
  }

  const layout = useMemo(() => layoutEvents(events), [events]);
  const editing = events.find((ev) => ev.id === editingId);
  const showNow = now >= DAY_START && now <= DAY_END;
  const hours = [];
  for (let h = START_HOUR; h <= END_HOUR; h++) hours.push(h);

  return (
    <Column>
      <Header>
        <Label>Schedule</Label>
        <Hint>Drag on the calendar to add a block</Hint>
      </Header>

      <Scroller ref={scrollRef}>
        <Grid style={{ height: GRID_HEIGHT }}>
          {hours.map((h) => (
            <HourLabel key={h} style={{ top: toPx(h * 60) }}>
              {formatTime(h * 60)}
            </HourLabel>
          ))}

          <Track
            ref={trackRef}
            onMouseDown={handleTrackDown}
            style={{ cursor: dragging ? "ns-resize" : "crosshair" }}
          >
            {hours.map((h) => (
              <Line key={h} style={{ top: toPx(h * 60) }} />
            ))}
            {hours.slice(0, -1).map((h) => (
              <Line key={`${h}-half`} $half style={{ top: toPx(h * 60 + 30) }} />
            ))}

            {events.map((ev) => {
              const { col, cols } = layout[ev.id];
              const mins = ev.end - ev.start;
              const height = mins * PX_PER_MIN;
              const compact = mins <= 15;
              const tasks = ev.tasks || [];
              const doneCount = tasks.filter((t) => t.done).length;
              // how many task lines fit under the title + time
              const room = Math.max(0, Math.floor((height - 40) / 16));
              return (
                <Block
                  key={ev.id}
                  $color={ev.color}
                  $dark={isDark(ev.color)}
                  $compact={compact}
                  $active={ev.id === editingId}
                  $dropping={ev.id === dropTarget}
                  style={{
                    top: toPx(ev.start) + 1,
                    height: height - 2,
                    left: `calc(${(col / cols) * 100}% + 2px)`,
                    width: `calc(${100 / cols}% - 4px)`,
                  }}
                  onMouseDown={(e) => handleBlockDown(e, ev, "move")}
                  onDragOver={(e) => {
                    if (!hasTodoDrag(e) || isDragFromBlock(ev.id)) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "copy";
                    if (dropTarget !== ev.id) setDropTarget(ev.id);
                  }}
                  onDragLeave={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget)) setDropTarget(null);
                  }}
                  onDrop={(e) => {
                    setDropTarget(null);
                    const item = readDroppedTodo(e);
                    if (!item || (item.source === "block" && item.sourceId === ev.id)) return;
                    e.preventDefault();
                    addItemToEvent(ev.id, item);
                  }}
                >
                  {compact ? (
                    <>
                      {ev.title && <BlockTitle>{ev.title}</BlockTitle>}
                      <BlockTime>{formatRange(ev.start, ev.end)}</BlockTime>
                      {tasks.length > 0 && (
                        <Progress>
                          {doneCount}/{tasks.length}
                        </Progress>
                      )}
                    </>
                  ) : (
                    <>
                      <BlockHead>
                        <BlockTitle>{ev.title || "Untitled"}</BlockTitle>
                        {tasks.length > 0 && (
                          <Progress>
                            {doneCount}/{tasks.length}
                          </Progress>
                        )}
                      </BlockHead>
                      <BlockTime>{formatRange(ev.start, ev.end)}</BlockTime>
                      {room > 0 && tasks.length > 0 && (
                        <TaskPreview>
                          {tasks.slice(0, room).map((t) => (
                            <TaskPreviewItem key={t.id} $done={t.done}>
                              {t.text}
                            </TaskPreviewItem>
                          ))}
                        </TaskPreview>
                      )}
                    </>
                  )}
                  <ResizeHandle onMouseDown={(e) => handleBlockDown(e, ev, "resize")} />
                </Block>
              );
            })}

            {draft && (
              <Draft
                style={{
                  top: toPx(draft.start),
                  height: (draft.end - draft.start) * PX_PER_MIN,
                }}
              >
                {formatRange(draft.start, draft.end)}
              </Draft>
            )}
          </Track>

          {showNow && (
            <>
              <NowLine style={{ top: toPx(now) }} />
              <NowLabel style={{ top: toPx(now) }}>{formatTime(now, false)}</NowLabel>
            </>
          )}
        </Grid>
      </Scroller>

      {events.length > 0 && <ClearButton onClick={handleClearAll}>Clear all</ClearButton>}

      {editing && (
        <BlockEditor
          event={editing}
          onChange={(patch) => updateEvent(editing.id, patch)}
          onDelete={() => deleteEvent(editing.id)}
          onClose={closeEditor}
        />
      )}
    </Column>
  );
}

export default Schedule;
