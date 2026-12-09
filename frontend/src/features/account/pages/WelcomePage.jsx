import { ArrowRight, Languages, PenLine, Search } from "lucide-react";
import { ButtonLink, Card, ui } from "../../../shared/components/ui/Ui.jsx";
import styles from "./WelcomePage.module.css";
const cultureCards = [
  { image: "sakura.jpg", alt: "Cành hoa anh đào nở trên nền trời xanh", term: "桜", reading: "sakura", description: "Hoa anh đào gắn với mùa xuân và những buổi ngắm hoa hanami.", to: "/writing/hiragana-s-0", action: "Thử viết chữ さ" },
  { image: "japan-temple.jpg", alt: "Phố cổ Kyoto với tháp chùa và nhà gỗ", term: "京都", reading: "Kyōto", description: "Những con phố nhỏ và mái chùa lưu dấu kiến trúc của cố đô.", to: "/kana", action: "Bắt đầu với Kana" },
  { image: "japan-spring.jpg", alt: "Mái chùa Nhật Bản nhìn ra thành phố và núi lúc hoàng hôn", term: "旅", reading: "tabi", description: "Một chữ Kanji nghĩa là chuyến đi. Tìm hiểu ý nghĩa và thử viết từng nét.", to: "/dictionary?q=旅", action: "Khám phá chữ 旅" },
];
export function WelcomePage() {
  return (
    <>
      <div className={styles.hero}>
        <div>
          <div className={styles.caption}>
            木漏れ日 · Học từng chút, nhớ thật lâu
          </div>
          <h1>
            Một khoảng lặng.
            <br />
            Một bước gần hơn
            <br />
            với tiếng Nhật.
          </h1>
          <p>
            Từ những nét kana đầu tiên đến JLPT N5–N4. Cùng Komorebi luyện viết,
            ôn đúng lúc và tìm niềm vui trong mỗi ngày học.
          </p>
          <div className={ui.row}>
            <ButtonLink to="/register">
              Bắt đầu học miễn phí <ArrowRight size={18} aria-hidden="true" />
            </ButtonLink>
            <ButtonLink to="/writing/hiragana-a-0" variant="secondary">
              <PenLine size={18} aria-hidden="true" /> Thử viết một chữ
            </ButtonLink>
          </div>
          <p>
            <small>Không cần tài khoản để tra cứu và xem thử.</small>
          </p>
        </div>
        <div className={styles.art} aria-hidden="true">
          <div className={styles.sun} />
          <div className={styles.mountain} />
          <div className={styles.foothills} />
          <div className={styles.blossoms} />
        </div>
      </div>
      <div className={ui.grid}>
        <Card title="Bảng chữ Kana">
          <p>
            Làm quen hiragana và katakana, xem cách viết, rồi tự tay thử lại.
          </p>
          <ButtonLink to="/kana" variant="tertiary">
            <Languages size={18} aria-hidden="true" /> Khám phá bảng Kana
          </ButtonLink>
        </Card>
        <Card title="Từ điển Nhật–Việt">
          <p>Tra cứu chữ Nhật, romaji, nghĩa Việt và âm Hán-Việt.</p>
          <ButtonLink to="/dictionary" variant="tertiary">
            <Search size={18} aria-hidden="true" /> Mở từ điển
          </ButtonLink>
        </Card>
      </div>
      <section className={styles.steps}>
        <h2>Học theo nhịp của bạn</h2>
        <p>Khám phá tiếng Nhật từ ba hình ảnh quen thuộc của văn hóa Nhật Bản.</p>
        <div className={styles.cultureGrid}>
          {cultureCards.map(({ image, alt, term, reading, description, to, action }) => (
            <Card key={image} className={styles.cultureCard}>
              <img src={`/images/${image}`} alt={alt} width="900" height="600" loading="lazy" />
              <div className={styles.cultureBody}>
                <h3><span lang="ja">{term}</span> <small>{reading}</small></h3>
                <p>{description}</p>
                <ButtonLink to={to} variant="tertiary" className={styles.cultureAction}>{action}<ArrowRight size={16} aria-hidden="true" /></ButtonLink>
              </div>
            </Card>
          ))}
        </div>
        <div className={ui.row}>
          <ButtonLink to="/teachers" variant="secondary">
            Tìm người đồng hành
          </ButtonLink>
          <ButtonLink to="/credits" variant="tertiary">
            Nguồn dữ liệu và giấy phép
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
