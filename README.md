# DỰ ÁN - HẬU CẦN QUÂN SỰ

Hệ thống **Defense AI Factory** sản xuất video YouTube phân tích vũ khí, kinh tế quốc phòng & hậu cần quân sự tự động từ A–Z trên máy cá nhân (`localhost:8765`).

## Tính năng tích hợp đầy đủ
1. **Tổng AI Agent tuần tự 5 bước (`http://localhost:8765/pipeline`)**:
   - **AI 1 · Săn Ý Tưởng Viral** (`defense-econ-yt/.agents/skills/defense-viral-topic-scout`) + `score_and_rank_ideas.py`.
   - **AI 2 · Viết Kịch Bản 20–30p & Kiểm Định** (`defense-econ-yt/.agents/skills/defense-econ-scriptwriter`) + `compile_and_validate.py`.
   - **AI 3 · Kiểm Duyệt QA & Ảnh Bìa A/B** đồng bộ thẳng lên bảng **Văn phòng**.
   - **AI 4 · Giọng Đọc Kokoro-82M (`hexgrad/kokoro`)** chạy cục bộ miễn phí + tự động trích xuất mốc thời gian từng từ & khớp `sub_beats`.
   - **AI 5 · Remotion Code-Video Producer** với đủ **9 thành phần đồ họa** chuẩn `defense-intelligence-dark` (`KineticHeroCounter`, `TacticalChapterHUD`, `UnitCostBreakdown`, `SankeyMoneyFlow`, `AnimatedDataChart`, `GlobalLogisticsMap`, `SupplyChainGraph`, `ReportQuoteCard`, `CostExchangeScale`).
2. **Văn phòng tiến độ (`http://localhost:8765/van-phong.html`)**: Quản lý nhiều video theo phần (`P0, P1, P2...`) × 5 khâu (*Đóng gói – Kịch bản – Giọng – Tư liệu – Dựng*) và duyệt ảnh bìa A/B.
3. **Xưởng Dựng Video (`http://localhost:8765/studio`)**: Xem trước realtime 30fps, chỉnh thông số từng cảnh tiếng Việt, Timeline đa lớp, xuất `.mp4` 1080p toàn bộ hoặc từng chương.
4. **Kho giọng Kokoro (`http://localhost:8765/voices`)**: Nghe thử & tinh chỉnh tốc độ các giọng tài liệu Anh/Mỹ (`bm_george`, `bm_lewis`, `am_michael`...).

---

## Hướng dẫn chạy trên máy mới (Windows)

### Yêu cầu cài sẵn
- **Node.js** (v18 hoặc mới hơn)
- **Python** (3.10 – 3.12)
- **Git**

### Các bước chạy nhanh (chỉ 3 bước)
```powershell
git clone <URL_REPO_CUA_BAN>
cd du-an-hau-can-quan-su
```
1. Nhấp đúp **`setup-new-machine.bat`** *(tự cài `npm install`, tạo `tts/.venv`, cài Kokoro-82M và build giao diện)*.
2. Nhấp đúp **`start-studio.bat`** → trình duyệt tự mở **`http://localhost:8765/pipeline`**.
3. *(Tùy chọn)* Vào **Cài đặt AI Key** trên góc phải để dán Gemini / OpenAI / Claude API Key nếu muốn AI tự viết kịch bản mới hoàn toàn.
