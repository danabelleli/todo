/* eslint-disable react/prop-types */
import styled from "styled-components";
import { useEffect, useState } from "react";
import DragHandle from "./DragHandle";
import { broadcastChange, useDataReplaced, useLinkSync } from "./linkSync";

const Section = styled.div`
  flex: none;
  padding: 16px var(--side) 14px;
`;

const Label = styled.div`
  margin-bottom: 11px;
  font-size: 12px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #161616;
  font-weight: 600;
  white-space: nowrap;
`;

const Row = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  gap: 13px;
  margin-bottom: 10px;
  opacity: ${(props) => (props.$dragging ? 0.4 : 1)};

  &:hover [data-handle] {
    opacity: 1;
  }
`;

const Circle = styled.button`
  flex: none;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 1.5px solid #cfcfcf;
  border-radius: 6px;
  background: transparent;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const Check = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  margin: -1.5px;
  border-radius: 6px;
  background: #1f1f1f;
  color: #fff;
  font-size: 12px;
`;

const Input = styled.input`
  flex: 1;
  min-width: 0;
  border: none;
  border-bottom: 1.5px solid transparent;
  background: transparent;
  font-family: inherit;
  font-size: var(--goal-size, 19px);
  line-height: 1.3;
  resize: none;
  field-sizing: content;
  color: #161616;
  padding: 3px 0;
  outline: none;
  text-decoration: ${(props) => (props.$done ? "line-through" : "none")};
  opacity: ${(props) => (props.$done ? 0.4 : 1)};

  &:focus {
    border-bottom-color: #1f1f1f;
  }

  &::placeholder {
    color: #bdbdbd;
  }
`;

const ClearButton = styled.button`
  flex: none;
  margin-top: 4px;
  border: none;
  background: transparent;
  cursor: pointer;
  font-size: 13px;
  color: #a0a0a0;
  padding: 0;
`;

function makeGoals() {
  const base = Date.now();
  return [0, 1, 2].map((i) => ({ id: base + i + Math.random(), text: "", done: false }));
}

// storageKey is "goals" or "weeklyGoals"; wrap lets long goals use several lines
function Goals({ storageKey, label, wrap }) {
  const [goals, setGoals] = useState(makeGoals);
  const [draggingId, setDraggingId] = useState(null);

  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length === 3) {
        // older saves have no ids; give them stable ones
        const base = Date.now();
        const withIds = parsed.map((g, i) => ({ id: base + i, ...g }));
        setGoals(withIds);
        localStorage.setItem(storageKey, JSON.stringify(withIds));
      }
    }
  }, [storageKey]);

  useDataReplaced(() => {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved) setGoals(saved);
  });

  function update(next) {
    setGoals(next);
    localStorage.setItem(storageKey, JSON.stringify(next));
  }

  // the linked copy inside a schedule block was checked or edited
  useLinkSync(({ source, sourceId, patch }) => {
    if (source !== "goal") return;
    setGoals((current) => {
      const next = current.map((g) => (g.id === sourceId ? { ...g, ...patch } : g));
      localStorage.setItem(storageKey, JSON.stringify(next));
      return next;
    });
  });

  function handleChange(i, value) {
    update(goals.map((g, j) => (j === i ? { ...g, text: value } : g)));
    broadcastChange("goal", goals[i].id, { text: value });
  }

  function handleToggle(i) {
    const goal = goals[i];
    update(goals.map((g, j) => (j === i ? { ...g, done: !g.done } : g)));
    broadcastChange("goal", goal.id, { done: !goal.done });
  }

  function handleClearAll() {
    update(makeGoals());
  }

  const hasContent = goals.some((g) => g.text || g.done);

  return (
    <Section>
      <Label>{label}</Label>
      {goals.map((g, i) => (
        <Row key={g.id} $dragging={draggingId === g.id}>
          {g.text.trim() && (
            <DragHandle
              item={{ source: "goal", sourceId: g.id, text: g.text.trim(), done: g.done }}
              onDragStart={() => setDraggingId(g.id)}
              onDragEnd={() => setDraggingId(null)}
            />
          )}
          <Circle onClick={() => handleToggle(i)}>
            {g.done && <Check>&#10003;</Check>}
          </Circle>
          <Input
            value={g.text}
            onChange={(e) => handleChange(i, e.target.value)}
            $done={g.done}
            {...(wrap && {
              as: "textarea",
              rows: 1,
              onKeyDown: (e) => e.key === "Enter" && e.preventDefault(),
            })}
          />
        </Row>
      ))}
      {hasContent && <ClearButton onClick={handleClearAll}>Clear all</ClearButton>}
    </Section>
  );
}

export default Goals;
