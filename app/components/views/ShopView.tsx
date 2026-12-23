import Icon from "../Icon";

const SHELVES = [
  { title: "직원 꾸미기", note: "헤어, 옷, 액세서리로 팀원 외형을 바꿔요", items: ["헤어", "상의", "하의", "안경·모자"] },
  { title: "사무실 꾸미기", note: "책상, 바닥, 벽, 소품으로 공간을 바꿔요", items: ["책상", "바닥", "벽지", "화분·소품"] },
];

export default function ShopView({ coins, onDaily }: { coins: number; onDaily: () => void }) {
  return (
    <>
      <section className="hero">
        <small>내 코인</small>
        <p className="big">{coins.toLocaleString("ko-KR")}</p>
        <p>상점은 곧 문을 열어요. 출석과 미션으로 코인을 모아 두면 직원과 사무실을 꾸미는 데 쓸 수 있어요. 코인은 현금으로 바꿀 수 없어요.</p>
        <button className="run" onClick={onDaily}>출석·미션 보기</button>
      </section>
      {SHELVES.map((s) => (
        <section key={s.title}>
          <h2>{s.title}</h2>
          <small>{s.note}</small>
          <div className="shelf">
            {s.items.map((name) => (
              <div key={name} className="slot" aria-disabled="true"><Icon name="lock" size={20} /><span>{name}</span><small>준비 중</small></div>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
