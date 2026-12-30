import styled from "styled-components";
import { useEffect, useState } from "react";
import Title from "../features/Title";
import Goals from "../features/Goals";
import Todo from "../features/Todo";
import Schedule from "../features/Schedule";
import BackupMenu from "../features/BackupMenu";
import BrainDump from "../features/BrainDump";
import { NARROW, STACKED } from "../features/breakpoints";
import { broadcastDataReplaced } from "../features/linkSync";
import { clearOldWeeks, dayKey, weekOf } from "../features/scheduleUtils";

const TABS = [
  { id: "daily", label: "Daily", color: "#d4e7fb" },
  { id: "weekly", label: "Weekly", color: "#e3dafb" },
  { id: "braindump", label: "Brain dump", color: "#d4e7fb" },
];

const Page = styled.div`
  height: 100vh;
  width: 100%;
  background: #eceae6;
  font-family: "Work Sans", system-ui, sans-serif;
  color: #1a1a1a;
  padding: 26px 8px 26px 26px;
  display: flex;
  justify-content: center;
  overflow: hidden;

  ${NARROW} {
    padding: 10px 4px 10px 10px;
  }
`;

const Card = styled.div`
  position: relative;
  z-index: 5; /* over the closed tabs, under the open one */
  flex: 1;
  min-width: 0;
  max-width: 1900px;
  background: #ffffff;
  border-radius: 14px;
  box-shadow: 0 1px 2px rgba(20, 20, 20, 0.05), 0 24px 60px -32px rgba(20, 20, 20, 0.28);
  display: flex;
  flex-direction: column;
  overflow: hidden;

  /* the block editor covers the whole window here, so lift it above the tabs */
  ${STACKED} {
    &:has([data-block-editor]) {
      z-index: 7;
    }
  }
`;

const Body = styled.div`
  flex: 1;
  display: grid;
  /* in the weekly view the left side is half as wide */
  grid-template-columns: ${(p) =>
    p.$week ? "minmax(0, 1fr) minmax(0, 3.7fr)" : "minmax(0, 1fr) minmax(0, 1.35fr)"};
  min-height: 0;

  ${STACKED} {
    display: block;
    overflow-y: auto;
  }
`;

const LeftColumn = styled.div`
  display: ${(p) => (p.$hidden ? "none" : "flex")};
  ${(p) => p.$week && "--side: 22px; --goal-size: 16px;"}
  flex-direction: column;
  min-height: 0;
  overflow-y: auto;
  border-right: 1px solid #efefef;

  ${STACKED} {
    overflow: visible;
    border-right: none;
    border-bottom: 1px solid #efefef;
  }
`;

// notebook divider tabs sticking out of the card's right edge
const TabRail = styled.nav`
  flex: none;
  display: flex;
  flex-direction: column;
  padding-top: 96px;
`;

const Tab = styled.button`
  position: relative;
  /* each tab lies slightly over the one below it, and the open one on top */
  z-index: ${(p) => (p.$active ? 6 : 4 - p.$index)};
  margin-top: ${(p) => (p.$index ? "-6px" : 0)};
  width: 36px;

  ${NARROW} {
    width: 28px;
  }
  margin-left: -4px;
  padding: 20px 0 20px 4px;
  border: none;
  border-radius: 0 10px 10px 0;
  cursor: pointer;
  writing-mode: vertical-rl;
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: ${(p) => (p.$active ? "#161616" : "#6f6f6f")};
  background: ${(p) => (p.$active ? "#ffffff" : p.$color)};
  box-shadow: ${(p) =>
    p.$active
      ? "4px 6px 14px -8px rgba(20, 20, 20, 0.25)"
      : "inset 6px 0 8px -6px rgba(20, 20, 20, 0.18), 0 2px 4px -1px rgba(20, 20, 20, 0.16)"};
  transition: background 0.15s ease, color 0.15s ease;

  &:hover {
    color: #161616;
  }
`;

// Today's date, kept right when Alba stays open past midnight.
function useToday() {
  const [today, setToday] = useState(() => dayKey());
  useEffect(() => {
    const check = () => {
      setToday(dayKey());
      if (clearOldWeeks()) broadcastDataReplaced();
    };
    const interval = setInterval(check, 30 * 1000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  return today;
}

function AppLayout() {
  const [tab, setTab] = useState(() => {
    const saved = localStorage.getItem("activeTab");
    return TABS.some((t) => t.id === saved) ? saved : "daily";
  });
  const [openedDay, setOpenedDay] = useState(null); // a day opened from the week; null is today
  const today = useToday();
  const day = openedDay || today;
  const week = tab === "weekly";
  const days = week ? weekOf(today) : [tab === "daily" ? day : today];

  function openTab(id) {
    setOpenedDay(null);
    setTab(id);
  }

  useEffect(() => {
    localStorage.setItem("activeTab", tab);
  }, [tab]);

  return (
    <Page>
      <Card>
        <Title days={days} />
        {tab !== "braindump" ? (
          <Body $week={week}>
            {/* both stay loaded, so goals keep in step with their copies in blocks */}
            <LeftColumn $hidden={week}>
              <Goals storageKey="goals" label={day === today ? "Top goals for today" : "Top goals"} />
              <Todo storageKey="todos" label="To-dos" active={!week} />
            </LeftColumn>
            <LeftColumn $hidden={!week} $week>
              <Goals storageKey="weeklyGoals" label="Weekly goals" wrap />
              <Todo storageKey="weeklyTodos" label="Weekly to-dos" active={week} />
            </LeftColumn>
            <Schedule
              key={week ? "week" : openedDay || "today"}
              days={days}
              today={today}
              onOpenDay={(d) => {
                setOpenedDay(d === today ? null : d);
                setTab("daily");
              }}
            />
          </Body>
        ) : (
          <BrainDump />
        )}
      </Card>
      <TabRail>
        {TABS.map((t, i) => (
          <Tab
            key={t.id}
            $active={tab === t.id}
            $color={t.color}
            $index={i}
            onClick={() => openTab(t.id)}
          >
            {t.label}
          </Tab>
        ))}
        <BackupMenu />
      </TabRail>
    </Page>
  );
}

export default AppLayout;
