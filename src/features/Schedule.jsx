/* eslint-disable react/prop-types */
import styled from "styled-components";
import { useEffect, useRef, useState } from "react";

const Column = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 0;
`;

const Header = styled.div`
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 34px 8px;
`;

const Label = styled.span`
  font-size: 12px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #161616;
  font-weight: 600;
`;

const Range = styled.span`
  font-size: 12px;
  color: #b0b0b0;
`;

const List = styled.div`
  position: relative;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 0 34px 12px;
`;

const Highlight = styled.div`
  position: absolute;
  left: 34px;
  right: 34px;
  border: 1.5px solid #1f1f1f;
  border-radius: 4px;
  pointer-events: none;
`;

const Row = styled.div`
  display: flex;
  align-items: stretch;
  gap: 14px;
  height: 30px;
  border-top: 1px solid #f1f1f1;
  background: ${(props) => props.$color || "transparent"};
`;

const HourLabel = styled.div`
  flex: none;
  width: 52px;
  display: flex;
  align-items: center;
  font-size: 12px;
  color: #a8a8a8;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.02em;
  white-space: nowrap;
`;

const Cell = styled.div`
  flex: 1;
  display: flex;
  align-items: center;
  gap: 9px;
  padding-left: 12px;
  border-left: 1px solid #f1f1f1;
`;

const Input = styled.input`
  flex: 1;
  border: none;
  background: transparent;
  font-size: 14.5px;
  line-height: 1;
  color: #161616;
  padding: 0;
  font-family: inherit;
  outline: none;

  &::placeholder {
    color: #d2d2d2;
  }
`;

const ClearButton = styled.button`
  flex: none;
  border: none;
  background: transparent;
  cursor: pointer;
  font-size: 13px;
  color: #a0a0a0;
  padding: 0 34px 12px;
  align-self: flex-start;
`;

const Picker = styled.div`
  position: absolute;
  top: 40px;
  right: 34px;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 9px;
  background: #1f1f1f;
  border-radius: 10px;
  padding: 8px 10px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
`;

const PickerLabel = styled.span`
  font-size: 12px;
  color: #cfcfcf;
  white-space: nowrap;
  margin-right: 2px;
`;

const ColorDot = styled.button`
  flex: none;
  width: 18px;
  height: 18px;
  border-radius: 5px;
  border: 1.5px solid rgba(255, 255, 255, 0.25);
  background: ${(props) => props.$bg};
  cursor: pointer;
  padding: 0;
`;

const NoneDot = styled.button`
  flex: none;
  width: 18px;
  height: 18px;
  border-radius: 5px;
  border: 1.5px solid rgba(255, 255, 255, 0.25);
  background: transparent;
  color: #cfcfcf;
  font-size: 12px;
  line-height: 1;
  cursor: pointer;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const COLORS = [
  "#dde7d9",
  "#f6ddd0",
  "#dbe6f0",
  "#e3ddf0",
  "#f5dde2",
];

function formatHour(h) {
  const ampm = h < 12 ? "AM" : "PM";
  let disp = h % 12;
  if (disp === 0) disp = 12;
  return `${disp} ${ampm}`;
}

const HOURS = Array.from({ length: 18 }, (_, i) => i + 5); // 5am..10pm

function Schedule() {
  const [schedule, setSchedule] = useState({});
  const [blockColors, setBlockColors] = useState({});
  const [dragging, setDragging] = useState(false);
  const [selection, setSelection] = useState(null); // { start, end }
  const pickerRef = useRef(null);

  useEffect(() => {
    const saved = localStorage.getItem("schedule");
    if (saved) setSchedule(JSON.parse(saved));
    const savedColors = localStorage.getItem("scheduleColors");
    if (savedColors) setBlockColors(JSON.parse(savedColors));
  }, []);

  useEffect(() => {
    if (!dragging) return;
    function handleUp() {
      setDragging(false);
    }
    window.addEventListener("mouseup", handleUp);
    return () => window.removeEventListener("mouseup", handleUp);
  }, [dragging]);

  useEffect(() => {
    if (dragging || !selection) return;
    function handleOutside(e) {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) {
        setSelection(null);
      }
    }
    window.addEventListener("mousedown", handleOutside);
    return () => window.removeEventListener("mousedown", handleOutside);
  }, [dragging, selection]);

  function handleChange(hour, value) {
    const next = { ...schedule, [hour]: value };
    setSchedule(next);
    localStorage.setItem("schedule", JSON.stringify(next));
  }

  function handleClearAll() {
    setSchedule({});
    setBlockColors({});
    localStorage.removeItem("schedule");
    localStorage.removeItem("scheduleColors");
  }

  function startSelect(h) {
    setDragging(true);
    setSelection({ start: h, end: h });
  }

  function extendSelect(h) {
    if (dragging) setSelection((s) => ({ start: s.start, end: h }));
  }

  function applyColor(color) {
    if (!selection) return;
    const lo = Math.min(selection.start, selection.end);
    const hi = Math.max(selection.start, selection.end);
    const next = { ...blockColors };
    for (let h = lo; h <= hi; h++) next[h] = color;
    setBlockColors(next);
    localStorage.setItem("scheduleColors", JSON.stringify(next));
    setSelection(null);
  }

  function clearColor() {
    if (!selection) return;
    const lo = Math.min(selection.start, selection.end);
    const hi = Math.max(selection.start, selection.end);
    const next = { ...blockColors };
    for (let h = lo; h <= hi; h++) delete next[h];
    setBlockColors(next);
    localStorage.setItem("scheduleColors", JSON.stringify(next));
    setSelection(null);
  }

  const hasContent =
    Object.values(schedule).some((text) => text && text.trim()) ||
    Object.keys(blockColors).length > 0;

  const selLo = selection ? Math.min(selection.start, selection.end) : null;
  const selHi = selection ? Math.max(selection.start, selection.end) : null;
  const ROW_HEIGHT = 30;

  return (
    <Column>
      <Header>
        <Label>Schedule</Label>
        <Range>5 AM &ndash; 10 PM</Range>
      </Header>
      <List>
        {HOURS.map((h) => {
          const text = schedule[h] || "";
          const color = blockColors[h];
          return (
            <Row
              key={h}
              $color={color}
              onMouseDown={(e) => {
                if (e.target.tagName === "INPUT") return;
                startSelect(h);
              }}
              onMouseEnter={() => extendSelect(h)}
            >
              <HourLabel>{formatHour(h)}</HourLabel>
              <Cell>
                <Input
                  value={text}
                  onChange={(e) => handleChange(h, e.target.value)}
                  placeholder="—"
                />
              </Cell>
            </Row>
          );
        })}
        {selection && (
          <Highlight
            style={{
              top: HOURS.indexOf(selLo) * ROW_HEIGHT,
              height: (selHi - selLo + 1) * ROW_HEIGHT,
            }}
          />
        )}
      </List>
      {hasContent && (
        <ClearButton onClick={handleClearAll}>Clear all</ClearButton>
      )}
      {selection && !dragging && (
        <Picker ref={pickerRef}>
          <PickerLabel>
            {formatHour(selLo)} &ndash; {formatHour(selHi + 1)}
          </PickerLabel>
          {COLORS.map((c) => (
            <ColorDot key={c} $bg={c} onClick={() => applyColor(c)} />
          ))}
          <NoneDot onClick={clearColor}>&times;</NoneDot>
        </Picker>
      )}
    </Column>
  );
}

export default Schedule;
