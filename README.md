# EngFlow 9+ · Không gian ôn thi Tiếng Anh (V-ACT & TNTHPTQG)

Ứng dụng web học tập cá nhân hoá **ưu tiên điện thoại & iPad**, chi phí gần như **0đ**, chạy trực tiếp cho nhóm bạn riêng biệt:

## Tính năng chính
- **Trang chủ "Hôm nay"**: Đếm ngược **V-ACT (T3)** & **TNTHPTQG (T6)**, nút **"Phiên cứu điểm 15 phút"**, kệ 6 nguồn tài liệu (555 bài đọc hiểu, Tổng ôn từ vựng, Thực chiến 7–8đ, Thực chiến 8–9đ cô PL, Khóa cô PL, Kiểm tra trên trường) & lộ trình 3 chặng.
- **Nạp bài kép ("siêu lười")**:
  - Chụp ảnh sách / tải PDF / Word / TXT → **AI OCR (Gemini Vision)** tự tách thành bài làm tương tác hoặc bộ thẻ Vocab / Phrasal Verb / Collocation / Word Form.
  - Chế độ **Sách giấy**: làm trên giấy trước → tô phiếu nhanh để đối chiếu đáp án & đánh dấu đúng câu sai/phân vân.
  - **AI tạo câu hỏi theo yêu cầu** (chọn dạng bài trường/V-ACT/TNTHPTQG + độ khó).
- **Highlight đa màu & Ghi chú trực tiếp**: Bôi đen từ/cụm trên bài đọc/câu hỏi → đổi màu & tên nhãn tuỳ thích trong **Cài đặt** → xem lại highlight vĩnh viễn + 1 chạm đẩy vào Kho từ SRS.
- **Kho từ · OpenQuiz Lab (đa chế độ + Trộn thông minh)**:
  - Lật thẻ 3D + phát âm US/UK
  - OpenQuiz gõ đáp án (kiểu ChatGPT)
  - **Phrasal Verb thiếu giới từ** (`come ____`)
  - **Collocation theo ngữ cảnh** (có cảnh báo bẫy động từ)
  - **Word Family Builder** (điền đủ N / V / Adj / Adv)
  - **Ghép cặp từ dễ nhầm**
  - Trắc nghiệm + **Trộn thông minh** + thuật toán lặp lại ngắt quãng **Leitner 5 hộp**.
- **Hỏi kỹ lại câu hỏi (AI Tutor Drawer)**: Phân tích bản chất, so sánh bẫy phương án nhiễu, lỗi hay gặp & kiến thức mở rộng 9+.
- **Đề thực chiến**: Chuẩn **TNTHPTQG (40 câu / 50p)**, **V-ACT (20 câu / 20p)**, **Kiểm tra trên trường (30 câu / 40p)**.
- **Chuỗi ngày học & Bảng xếp hạng chăm học (XP)**: Lịch nhiệt 28 ngày + xếp hạng theo nỗ lực học mỗi ngày.

---

## Cách chạy trên máy tính
```bash
npm install
npm run dev
```

## Cách đưa lên mạng MIỄN PHÍ để dùng trên điện thoại / iPad
1. Đẩy thư mục này lên **GitHub** (repo Private hoặc Public).
2. Đăng nhập **Vercel** hoặc **Netlify** → chọn repo → bấm Deploy (lệnh build: `npm run build`, thư mục output: `dist`).
3. Mở link trên điện thoại/iPad → bấm **Chia sẻ → Thêm vào màn hình chính** để dùng như app!

## Cách bật AI OCR & Gia sư giải sâu (0đ)
1. Vào [Google AI Studio](https://aistudio.google.com/apikey) tạo 1 Gemini API key miễn phí.
2. Mở app → **Cài đặt → Gemini API Key** → dán & Lưu. *(Key chỉ lưu riêng trên máy của bạn).*

## Cách bật Tài khoản Cloud & Bảng xếp hạng thật cho nhóm bạn (Supabase 0đ)
1. Tạo 1 project miễn phí trên [Supabase](https://supabase.com).
2. Vào **SQL Editor** → copy toàn bộ nội dung file [`supabase/schema.sql`](./supabase/schema.sql) → dán & bấm **Run**.
3. Vào **Project Settings → API** → copy **Project URL** & **anon public key**.
4. Mở app → **Cài đặt → Tài khoản Cloud** → dán 2 thông tin trên → Đăng ký tài khoản & dùng chung 1 **Mã nhóm BXH** với bạn bè!
   - Toàn bộ ảnh/sách/highlight/ghi chú được khoá bảo mật bằng **RLS (Row Level Security)** — chỉ chủ tài khoản mới xem được.
