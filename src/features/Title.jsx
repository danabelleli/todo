import styled from "styled-components";

const HeaderBar = styled.div`
  flex: none;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  padding: 16px 34px 14px;
  border-bottom: 1px solid #efefef;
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
  text-transform: capitalize;
`;

const DateBlock = styled.div`
  text-align: right;
  max-width: 360px;
`;

const DateNum = styled.div`
  font-family: "Newsreader", serif;
  font-size: 30px;
  font-weight: 400;
  line-height: 1;
  color: #161616;
`;

function Title() {
  const now = new Date();
  const weekday = now.toLocaleDateString("en-US", { weekday: "long" });
  const dateNum = now.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
  });

  const hours = now.getHours();
  let greeting;
  if (hours >= 5 && hours <= 11) {
    greeting = "good morning";
  } else if (hours >= 12 && hours <= 16) {
    greeting = "good afternoon";
  } else if (hours >= 17 && hours <= 20) {
    greeting = "good evening";
  } else {
    greeting = "good night";
  }

  return (
    <HeaderBar>
      <div>
        <Weekday>{weekday}</Weekday>
        <Greeting>{greeting}, dana</Greeting>
      </div>
      <DateBlock>
        <DateNum>{dateNum}</DateNum>
      </DateBlock>
    </HeaderBar>
  );
}

export default Title;
