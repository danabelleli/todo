/* eslint-disable react/prop-types */
import styled from "styled-components";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  COLORS,
  DAY_END,
  DAY_START,
  SNAP,
  formatDuration,
  hasTodoDrag,
  isDragFromBlock,
  readDroppedTodo,
  taskFromItem,
} from "./scheduleUtils";
import { broadcastChange, broadcastDropped } from "./linkSync";
import { NARROW, STACKED } from "./breakpoints";
import ColorWheel from "./ColorWheel";
import DragHandle from "./DragHandle";
import PrimaryButton from "./PrimaryButton";
import TimePicker from "./TimePicker";

const Backdrop = styled.div`
  position: absolute;
  inset: 0;
  z-index: 20;
  background: rgba(236, 234, 230, 0.55);
  backdrop-filter: blur(1.5px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;

  /* the schedule may be partly scrolled away, so cover the window instead */
  ${STACKED} {
    position: fixed;
  }

  ${NARROW} {
    padding: 12px;
  }
`;

const Card = styled.div`
  position: relative;
  width: 100%;
  max-width: 480px;
  max-height: 100%;
  display: flex;
  flex-direction: column;
  background: #ffffff;
  border-radius: 14px;
  border: 1px solid #ecebe8;
  box-shadow: 0 1px 2px rgba(20, 20, 20, 0.05), 0 24px 60px -24px rgba(20, 20, 20, 0.3);
  overflow: hidden;
  outline: ${(p) => (p.$dropping ? "2px dashed #9a9a9a" : "none")};
  outline-offset: -6px;
`;

const ColorBand = styled.div`
  flex: none;
  height: 8px;
  background: ${(p) => p.$color};
`;

const Body = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 18px 22px 8px;
  display: flex;
  flex-direction: column;
  gap: 18px;
`;

const TitleInput = styled.input`
  width: 100%;
  border: none;
  background: transparent;
  font-family: "Newsreader", serif;
  font-size: 24px;
  font-weight: 500;
  letter-spacing: -0.01em;
  color: #161616;
  padding: 0;
  outline: none;

  &::placeholder {
    color: #c4c4c4;
  }
`;

const MetaRow = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 10px;
  font-size: 13px;
  color: #8a8a8a;
`;

const TimeLabel = styled.div`
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 12px;
  color: #8a8a8a;
`;

const Duration = styled.span`
  align-self: flex-end;
  padding-bottom: 9px;
`;

const Swatches = styled.div`
  display: flex;
  gap: 7px;
`;

const SELECTED_RING = "0 0 0 2px #fff, 0 0 0 3.5px #1f1f1f";

const Swatch = styled.button`
  width: 22px;
  height: 22px;
  border-radius: 50%;
  padding: 0;
  cursor: pointer;
  background: ${(p) => p.$bg};
  border: 1px solid rgba(0, 0, 0, 0.06);
  box-shadow: ${(p) => (p.$selected ? SELECTED_RING : "none")};
`;

const SectionLabel = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 11.5px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #161616;
  font-weight: 600;
`;

const SectionMeta = styled.span`
  font-size: 12px;
  letter-spacing: 0;
  text-transform: none;
  font-weight: 400;
  color: #b0b0b0;
`;

const TaskRow = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 5px 0;
  border-bottom: 1px solid #f3f3f3;

  opacity: ${(p) => (p.$dragging ? 0.4 : 1)};

  &:hover button[data-remove],
  &:hover [data-handle] {
    opacity: 1;
  }
`;

const CheckButton = styled.button`
  flex: none;
  width: 18px;
  height: 18px;
  padding: 0;
  border: 1.5px solid ${(p) => (p.$done ? "#1f1f1f" : "#cfcfcf")};
  border-radius: 5px;
  background: ${(p) => (p.$done ? "#1f1f1f" : "transparent")};
  color: #fff;
  font-size: 11px;
  line-height: 1;
  cursor: pointer;
`;

const TaskInput = styled.input`
  flex: 1;
  min-width: 0;
  border: none;
  background: transparent;
  font-family: inherit;
  font-size: 14.5px;
  color: #161616;
  padding: 2px 0;
  outline: none;
  text-decoration: ${(p) => (p.$done ? "line-through" : "none")};
  opacity: ${(p) => (p.$done ? 0.42 : 1)};

  &::placeholder {
    color: #bdbdbd;
  }
`;

const RemoveButton = styled.button`
  flex: none;
  border: none;
  background: transparent;
  cursor: pointer;
  color: #c4c4c4;
  font-size: 17px;
  line-height: 1;
  padding: 0 2px;
  opacity: 0;

  &:hover {
    color: #888;
  }
`;

const AddRow = styled(TaskRow)`
  border-bottom: none;
`;

const Plus = styled.span`
  flex: none;
  width: 18px;
  text-align: center;
  color: #bdbdbd;
  font-size: 16px;
`;

const DropHint = styled.div`
  margin-top: 6px;
  font-size: 12px;
  color: #b0b0b0;
`;

const Notes = styled.textarea`
  width: 100%;
  min-height: 110px;
  resize: none;
  overflow: hidden;
  border: 1px solid #efeeeb;
  border-radius: 10px;
  background: #fafaf9;
  font-family: inherit;
  font-size: 14.5px;
  line-height: 1.55;
  color: #161616;
  padding: 10px 12px;
  outline: none;

  &:focus {
    border-color: #d6d6d6;
    background: #fff;
  }

  &::placeholder {
    color: #bdbdbd;
  }
`;

const Footer = styled.div`
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 22px 14px;
  border-top: 1px solid #f1f1f1;
`;

const GhostButton = styled.button`
  border: none;
  background: transparent;
  cursor: pointer;
  font-family: inherit;
  font-size: 13px;
  color: #b4544a;
  padding: 6px 0;
`;

const BULLET_RE = /^(\s*)([-*•]|\d+[.)])\s(.*)$/;

// Textarea that grows with its content and continues bullet / numbered lists.
function SmartNotes({ value, onChange }) {
  const ref = useRef(null);
  const caretRef = useRef(null);

  useLayoutEffect(() => {
    const el = ref.current;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
    if (caretRef.current != null) {
      el.selectionStart = el.selectionEnd = caretRef.current;
      caretRef.current = null;
    }
  }, [value]);

  function handleKeyDown(e) {
    if (e.key !== "Enter" || e.shiftKey) return;
    const el = e.target;
    const pos = el.selectionStart;
    if (pos !== el.selectionEnd) return;
    const lineStart = value.lastIndexOf("\n", pos - 1) + 1;
    const line = value.slice(lineStart, pos);
    const match = line.match(BULLET_RE);
    if (!match) return;

    e.preventDefault();
    const [, indent, marker, rest] = match;
    if (!rest.trim()) {
      // empty bullet: end the list
      onChange(value.slice(0, lineStart) + value.slice(pos));
      caretRef.current = lineStart;
      return;
    }
    let next = marker;
    const num = parseInt(marker, 10);
    if (!Number.isNaN(num)) next = `${num + 1}${marker.slice(-1)}`;
    const insert = `\n${indent}${next} `;
    onChange(value.slice(0, pos) + insert + value.slice(pos));
    caretRef.current = pos + insert.length;
  }

  return (
    <Notes
      ref={ref}
      value={value}
      placeholder={"Write anything… start a line with “- ” or “1. ” for a list"}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={handleKeyDown}
    />
  );
}

function BlockEditor({ event, onChange, onDelete, onClose }) {
  const [newTask, setNewTask] = useState("");
  const [dropping, setDropping] = useState(false);
  const [draggingId, setDraggingId] = useState(null);
  const tasks = event.tasks || [];

  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function setTasks(next) {
    onChange({ tasks: next });
  }

  function addTask(text) {
    const value = text.trim();
    if (!value) return;
    setTasks([...tasks, { id: Date.now() + Math.random(), text: value, done: false }]);
  }

  const done = tasks.filter((t) => t.done).length;

  return (
    <Backdrop data-block-editor onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <Card
        $dropping={dropping}
        onDragOver={(e) => {
          if (!hasTodoDrag(e) || isDragFromBlock(event.id)) return;
          e.preventDefault();
          setDropping(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setDropping(false);
        }}
        onDrop={(e) => {
          setDropping(false);
          const item = readDroppedTodo(e);
          if (!item || (item.source === "block" && item.sourceId === event.id)) return;
          e.preventDefault();
          setTasks([...tasks, taskFromItem(item)]);
          broadcastDropped(item);
        }}
      >
        <ColorBand $color={event.color} />
        <Body>
          <div>
            <TitleInput
              autoFocus={!event.title}
              placeholder="Untitled block"
              value={event.title}
              onChange={(e) => onChange({ title: e.target.value })}
            />
            <MetaRow style={{ marginTop: 12, alignItems: "flex-start", gap: "8px 12px" }}>
              <TimeLabel>
                Start
                <TimePicker
                  value={event.start}
                  min={DAY_START}
                  max={DAY_END - SNAP}
                  onChange={(start) => {
                    const len = event.end - event.start;
                    onChange({ start, end: Math.min(start + len, DAY_END) });
                  }}
                />
              </TimeLabel>
              <TimeLabel>
                End
                <TimePicker
                  value={event.end}
                  min={event.start + SNAP}
                  max={DAY_END}
                  onChange={(end) => onChange({ end })}
                />
              </TimeLabel>
              <Duration>{formatDuration(event.end - event.start)}</Duration>
            </MetaRow>
            <MetaRow style={{ marginTop: 12 }}>
              <Swatches>
                {COLORS.map((c) => (
                  <Swatch
                    key={c.value}
                    title={c.name}
                    $bg={c.value}
                    $selected={event.color === c.value}
                    onClick={() => onChange({ color: c.value })}
                  />
                ))}
                <ColorWheel
                  value={event.color}
                  onChange={(color) => onChange({ color })}
                  size={22}
                  ring={SELECTED_RING}
                />
              </Swatches>
            </MetaRow>
          </div>

          <div>
            <SectionLabel>
              Tasks
              {tasks.length > 0 && (
                <SectionMeta>
                  {done}/{tasks.length} done
                </SectionMeta>
              )}
            </SectionLabel>
            {tasks.map((t) => (
              <TaskRow key={t.id} $dragging={draggingId === t.id}>
                <DragHandle
                  title="Drag to the to-do list or another block"
                  item={{
                    source: "block",
                    sourceId: event.id,
                    taskId: t.id,
                    text: t.text,
                    done: t.done,
                    link: t.source ? { source: t.source, sourceId: t.sourceId } : undefined,
                  }}
                  onDragStart={() => setDraggingId(t.id)}
                  onDragEnd={() => setDraggingId(null)}
                />
                <CheckButton
                  $done={t.done}
                  onClick={() => {
                    setTasks(tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)));
                    broadcastChange(t.source, t.sourceId, { done: !t.done });
                  }}
                >
                  {t.done && "✓"}
                </CheckButton>
                <TaskInput
                  $done={t.done}
                  value={t.text}
                  onChange={(e) => {
                    const text = e.target.value;
                    setTasks(tasks.map((x) => (x.id === t.id ? { ...x, text } : x)));
                    broadcastChange(t.source, t.sourceId, { text });
                  }}
                />
                <RemoveButton
                  data-remove
                  onClick={() => setTasks(tasks.filter((x) => x.id !== t.id))}
                >
                  &times;
                </RemoveButton>
              </TaskRow>
            ))}
            <AddRow>
              <Plus>+</Plus>
              <TaskInput
                placeholder="Add a task…"
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    addTask(newTask);
                    setNewTask("");
                  }
                }}
              />
            </AddRow>
            <DropHint>Tip: drag a to-do or goal onto a block or here, or drag a task back to your to-dos.</DropHint>
          </div>

          <div>
            <SectionLabel>Notes</SectionLabel>
            <SmartNotes
              value={event.notes || ""}
              onChange={(notes) => onChange({ notes })}
            />
          </div>
        </Body>
        <Footer>
          <GhostButton onClick={onDelete}>Delete block</GhostButton>
          <PrimaryButton onClick={onClose}>Done</PrimaryButton>
        </Footer>
      </Card>
    </Backdrop>
  );
}

export default BlockEditor;
