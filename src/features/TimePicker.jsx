/* eslint-disable react/prop-types */
import styled from "styled-components";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ClockIcon } from "@heroicons/react/24/outline";
import { clamp, formatTime } from "./scheduleUtils";

const PANEL_HEIGHT = 232;
const PANEL_WIDTH = 184;

const Field = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-width: 118px;
  padding: 7px 10px 7px 12px;
  background: #ffffff;
  border: 1px solid ${(p) => (p.$open ? "#bdbdbd" : "#e6e5e2")};
  box-shadow: ${(p) => (p.$open ? "0 0 0 3px #f1f0ed" : "none")};
  border-radius: 9px;
  font-family: inherit;
  font-size: 14px;
  color: #161616;
  cursor: pointer;

  &:hover {
    border-color: #cfcfcf;
  }

  svg {
    width: 17px;
    height: 17px;
    color: #8a8a8a;
  }
`;

const Panel = styled.div`
  position: fixed;
  z-index: 1000;
  display: flex;
  height: ${PANEL_HEIGHT}px;
  padding: 6px;
  background: #ffffff;
  border: 1px solid #ecebe8;
  border-radius: 12px;
  box-shadow: 0 1px 2px rgba(20, 20, 20, 0.05), 0 16px 40px -16px rgba(20, 20, 20, 0.25);
  font-family: "Work Sans", system-ui, sans-serif;
`;

const Column = styled.div`
  position: relative;
  width: 56px;
  overflow-y: auto;
  scrollbar-width: none;
  padding: 2px 4px;

  &::-webkit-scrollbar {
    display: none;
  }

  & + & {
    border-left: 1px solid #f1f0ee;
  }
`;

const Cell = styled.button`
  display: block;
  width: 100%;
  margin: 2px 0;
  padding: 8px 0;
  border: none;
  border-radius: 8px;
  font-family: inherit;
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  text-align: center;
  cursor: pointer;
  background: ${(p) => (p.$selected ? "#f1f0ed" : "transparent")};
  color: ${(p) => (p.$selected ? "#161616" : "#4a4a4a")};
  font-weight: ${(p) => (p.$selected ? 600 : 400)};

  &:hover:not(:disabled) {
    background: ${(p) => (p.$selected ? "#f1f0ed" : "#f8f7f5")};
  }

  &:disabled {
    color: #d4d4d4;
    cursor: default;
  }
`;

const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

const toMinutes = (h12, m, pm) => ((h12 % 12) + (pm ? 12 : 0)) * 60 + m;

// Keeps the selected cell of a column in view when the panel opens.
function useCenterSelected(colRef, open) {
  useLayoutEffect(() => {
    const col = colRef.current;
    const sel = col?.querySelector("[data-selected]");
    if (sel) col.scrollTop = sel.offsetTop - col.clientHeight / 2 + sel.offsetHeight / 2;
  }, [colRef, open]);
}

// A time field that opens hour / minute / AM-PM columns.
// Times outside [min, max] are greyed out; a pick is clamped into range.
function TimePicker({ value, min, max, onChange }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const fieldRef = useRef(null);
  const panelRef = useRef(null);
  const hourCol = useRef(null);
  const minCol = useRef(null);

  const h24 = Math.floor(value / 60);
  const minute = value % 60;
  const pm = h24 >= 12;
  const hour12 = h24 % 12 || 12;
  const inRange = (m) => m >= min && m <= max;
  const pick = (h, m, isPm) => onChange(clamp(toMinutes(h, m, isPm), min, max));

  useCenterSelected(hourCol, open);
  useCenterSelected(minCol, open);

  function toggle() {
    if (open) return setOpen(false);
    const r = fieldRef.current.getBoundingClientRect();
    const below = window.innerHeight - r.bottom > PANEL_HEIGHT + 12;
    setPos({
      left: clamp(r.left, 8, window.innerWidth - PANEL_WIDTH - 8),
      top: below ? r.bottom + 6 : Math.max(8, r.top - PANEL_HEIGHT - 6),
    });
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    function onDown(e) {
      if (!panelRef.current?.contains(e.target) && !fieldRef.current?.contains(e.target)) {
        setOpen(false);
      }
    }
    function onKey(e) {
      if (e.key === "Escape") {
        // close just the picker, not the whole block editor
        e.stopPropagation();
        setOpen(false);
      }
    }
    function onScroll(e) {
      if (!panelRef.current?.contains(e.target)) setOpen(false);
    }
    const close = () => setOpen(false);
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  return (
    <>
      <Field ref={fieldRef} type="button" $open={open} onClick={toggle}>
        {formatTime(value)}
        <ClockIcon />
      </Field>
      {open &&
        createPortal(
          <Panel ref={panelRef} style={pos}>
            <Column ref={hourCol}>
              {HOURS.map((h) => (
                <Cell
                  key={h}
                  type="button"
                  $selected={h === hour12}
                  data-selected={h === hour12 || undefined}
                  disabled={!MINUTES.some((m) => inRange(toMinutes(h, m, pm)))}
                  onClick={() => pick(h, minute, pm)}
                >
                  {String(h).padStart(2, "0")}
                </Cell>
              ))}
            </Column>
            <Column ref={minCol}>
              {MINUTES.map((m) => (
                <Cell
                  key={m}
                  type="button"
                  $selected={m === minute}
                  data-selected={m === minute || undefined}
                  disabled={!inRange(toMinutes(hour12, m, pm))}
                  onClick={() => pick(hour12, m, pm)}
                >
                  {String(m).padStart(2, "0")}
                </Cell>
              ))}
            </Column>
            <Column>
              {[false, true].map((isPm) => (
                <Cell
                  key={String(isPm)}
                  type="button"
                  $selected={isPm === pm}
                  disabled={isPm ? max < 720 : min >= 720}
                  onClick={() => pick(hour12, minute, isPm)}
                >
                  {isPm ? "PM" : "AM"}
                </Cell>
              ))}
            </Column>
          </Panel>,
          document.body
        )}
    </>
  );
}

export default TimePicker;
