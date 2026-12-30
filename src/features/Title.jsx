/* eslint-disable react/prop-types */
import styled from "styled-components";
import { NARROW } from "./breakpoints";
import { useDataReplaced } from "./linkSync";
import { dateFromKey } from "./scheduleUtils";
import { useEffect, useRef, useState } from "react";

const HeaderBar = styled.div`
  flex: none;
  display: flex;
  align-items: flex-end;
  gap: 16px;
  padding: 16px var(--side) 14px;
  border-bottom: 1px solid #efefef;
`;

// Hidden in very narrow windows, where it would push the greeting onto another line
const Logo = styled.img`
  flex: none;
  align-self: center;
  width: 40px;
  height: 40px;
  margin-right: -2px;

  ${NARROW} {
    display: none;
  }
`;

const Weekday = styled.div`
  font-size: 12px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #a8a8a8;
  font-weight: 600;
`;

const Greeting = styled.h1`
  margin: 3px 0 0;
  font-family: "Newsreader", serif;
  font-weight: 500;
  font-size: 27px;
  line-height: 1.05;
  letter-spacing: -0.015em;
  color: #161616;
  overflow-wrap: anywhere;

  ${NARROW} {
    font-size: 21px;
  }
`;

const NameButton = styled.button`
  border: none;
  background: transparent;
  padding: 0;
  font: inherit;
  letter-spacing: inherit;
  color: inherit;
  cursor: text;
`;

// ", your name?" shown until a name is set
const NamePrompt = styled(NameButton)`
  color: #c4c4c4;
  opacity: ${(p) => (p.$visible ? 1 : 0)};
  transition: opacity 0.15s ease;

  ${Greeting}:hover &,
  &:focus-visible {
    opacity: 1;
  }
`;

const NameInput = styled.input`
  field-sizing: content;
  min-width: 110px;
  max-width: min(320px, 100%);
  height: 1.05em;
  border: none;
  background: transparent;
  box-shadow: 0 1.5px 0 #1f1f1f;
  padding: 0;
  font: inherit;
  letter-spacing: inherit;
  color: inherit;
  outline: none;

  &::placeholder {
    color: #c4c4c4;
  }
`;

const DateBlock = styled.div`
  flex: none;
  margin-left: auto;
  text-align: right;
`;

const DateNum = styled.div`
  font-family: "Newsreader", serif;
  font-size: 30px;
  font-weight: 400;
  line-height: 1;
  color: #161616;

  ${NARROW} {
    font-size: 21px;
  }
`;

const NAME_KEY = "userName";
const FIRST_DAY_KEY = "firstOpenedOn";

// The name in the greeting: click to edit. Without one, a grey prompt shows on
// the first day, and after that only when the greeting is hovered.
function EditableName() {
  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) || "");
  const [draft, setDraft] = useState(null); // null when not editing
  const cancelled = useRef(false);
  const today = new Date().toDateString();
  const [firstDay] = useState(() => localStorage.getItem(FIRST_DAY_KEY) || today);

  useEffect(() => {
    localStorage.setItem(FIRST_DAY_KEY, firstDay);
  }, [firstDay]);

  useDataReplaced(() => setName(localStorage.getItem(NAME_KEY) || ""));

  function startEditing() {
    cancelled.current = false;
    setDraft(name);
  }

  // Enter, Escape and clicking away all end up here through blur
  function finish() {
    if (!cancelled.current) {
      const value = draft.trim();
      setName(value);
      localStorage.setItem(NAME_KEY, value);
    }
    setDraft(null);
  }

  if (draft !== null) {
    return (
      <>
        ,{" "}
        <NameInput
          autoFocus
          aria-label="Your name"
          placeholder="your name"
          maxLength={30}
          spellCheck={false}
          autoComplete="off"
          value={draft}
          onFocus={(e) => e.target.select()}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={finish}
          onKeyDown={(e) => {
            if (e.key === "Escape") cancelled.current = true;
            if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur();
          }}
        />
      </>
    );
  }

  if (name) {
    return (
      <>
        ,{" "}
        <NameButton type="button" title="Click to change your name" onClick={startEditing}>
          {name}
        </NameButton>
      </>
    );
  }

  return (
    <NamePrompt type="button" $visible={firstDay === today} onClick={startEditing}>
      , your name?
    </NamePrompt>
  );
}

// days holds the one day on screen, or the seven days of the week
function Title({ days }) {
  const now = new Date();
  const first = dateFromKey(days[0]);
  const last = dateFromKey(days[days.length - 1]);
  const week = days.length > 1;
  const short = { month: "short", day: "numeric" };
  const weekday = week ? "This week" : first.toLocaleDateString("en-US", { weekday: "long" });
  const dateNum = week
    ? `${first.toLocaleDateString("en-US", short)} – ${last.toLocaleDateString("en-US", short)}`
    : first.toLocaleDateString("en-US", { month: "long", day: "numeric" });

  const hours = now.getHours();
  let greeting;
  if (hours >= 5 && hours <= 11) {
    greeting = "Good Morning";
  } else if (hours >= 12 && hours <= 16) {
    greeting = "Good Afternoon";
  } else if (hours >= 17 && hours <= 20) {
    greeting = "Good Evening";
  } else {
    greeting = "Good Night";
  }

  return (
    <HeaderBar>
      <Logo src="/daily-logo-dark.svg" alt="Alba" />
      <div>
        <Weekday>{weekday}</Weekday>
        <Greeting>
          {greeting}
          <EditableName />
        </Greeting>
      </div>
      <DateBlock>
        <DateNum>{dateNum}</DateNum>
      </DateBlock>
    </HeaderBar>
  );
}

export default Title;
