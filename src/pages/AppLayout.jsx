import styled from "styled-components";
import Title from "../features/Title";
import Goals from "../features/Goals";
import Todo from "../features/Todo";
import Schedule from "../features/Schedule";

const Page = styled.div`
  height: 100vh;
  width: 100vw;
  background: #eceae6;
  font-family: "Hanken Grotesk", system-ui, sans-serif;
  color: #1a1a1a;
  padding: 26px;
  display: flex;
  overflow: hidden;
`;

const Card = styled.div`
  flex: 1;
  background: #ffffff;
  border-radius: 14px;
  box-shadow: 0 1px 2px rgba(20, 20, 20, 0.05), 0 24px 60px -32px rgba(20, 20, 20, 0.28);
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

const Body = styled.div`
  flex: 1;
  display: grid;
  grid-template-columns: 1fr 1.35fr;
  min-height: 0;
`;

const LeftColumn = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 0;
  border-right: 1px solid #efefef;
`;

function AppLayout() {
  return (
    <Page>
      <Card>
        <Title />
        <Body>
          <LeftColumn>
            <Goals />
            <Todo />
          </LeftColumn>
          <Schedule />
        </Body>
      </Card>
    </Page>
  );
}

export default AppLayout;
