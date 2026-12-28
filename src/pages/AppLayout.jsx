import styled from "styled-components";
import { useEffect, useState } from "react";
import Title from "../features/Title";
import Goals from "../features/Goals";
import Todo from "../features/Todo";
import Schedule from "../features/Schedule";
import BackupMenu from "../features/BackupMenu";
import BrainDump from "../features/BrainDump";
import { NARROW, STACKED } from "../features/breakpoints";

const TABS = [
  { id: "planner", label: "Planner", color: "#d4e7fb" },
  { id: "braindump", label: "Brain dump", color: "#faefc4" },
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
  z-index: 1;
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
      z-index: 3;
    }
  }
`;

const Body = styled.div`
  flex: 1;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.35fr);
  min-height: 0;

  ${STACKED} {
    display: block;
    overflow-y: auto;
  }
`;

const LeftColumn = styled.div`
  display: flex;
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
  gap: 8px;
  padding-top: 96px;
`;

const Tab = styled.button`
  position: relative;
  z-index: ${(p) => (p.$active ? 2 : 0)};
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
      : "inset 6px 0 8px -6px rgba(20, 20, 20, 0.18)"};
  transition: background 0.15s ease, color 0.15s ease;

  &:hover {
    color: #161616;
  }
`;

function AppLayout() {
  const [tab, setTab] = useState(() => localStorage.getItem("activeTab") || "planner");

  useEffect(() => {
    localStorage.setItem("activeTab", tab);
  }, [tab]);

  return (
    <Page>
      <Card>
        <Title />
        {tab === "planner" ? (
          <Body>
            <LeftColumn>
              <Goals />
              <Todo />
            </LeftColumn>
            <Schedule />
          </Body>
        ) : (
          <BrainDump />
        )}
      </Card>
      <TabRail>
        {TABS.map((t) => (
          <Tab
            key={t.id}
            $active={tab === t.id}
            $color={t.color}
            onClick={() => setTab(t.id)}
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
