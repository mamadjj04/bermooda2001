# Bermooda — Local AI Edition

این نسخه به‌صورت **local-first** بازطراحی شده است: هیچ درخواست متنی یا تصویری به OpenAI، Anthropic، Google یا Pollinations ارسال نمی‌شود. موتورهای متن از Ollama و تصویر از ComfyUI روی دستگاه/شبکه محلی استفاده می‌کنند.

## معماری چهار موتور

| موتور | مدل/Runtime پایه | نام محلی داخل برنامه |
|---|---|---|
| Bermooda Hi | Qwen3 1.7B (Q4) در Ollama | `bermooda-hi` |
| Bermooda Code | Qwen2.5-Coder 1.5B در Ollama | `bermooda-code` |
| Bermooda Ask | Qwen3 1.7B با System Prompt تخصصی | `bermooda-ask` |
| Bermooda Picture | ComfyUI + Stable Diffusion 1.5 | ComfyUI محلی |

مدل‌های Hi و Ask، نسخه‌های شخصی‌سازی‌شده با Modelfile و دستورالعمل هستند؛ **این کار آموزش وزن‌های تازه از صفر یا fine-tuning نیست**. کد از مدل پایه تخصصی Qwen2.5-Coder 1.5B استفاده می‌کند. مدل‌های برمودا نسخه‌های شخصی‌سازی‌شده با Modelfile و دستورالعمل هستند؛ این کار آموزش وزن‌های تازه از صفر یا fine-tuning نیست. مجوز هر مدل پایه را پیش از استفاده تجاری بررسی کنید. Qwen3 1.7B و Qwen2.5-Coder 1.5B در صفحات مدل Ollama با Apache 2.0 معرفی شده‌اند.

## راه‌اندازی موتورهای متن

### macOS (Intel و Apple Silicon)

۱. Ollama را از [صفحه رسمی دانلود](https://ollama.com/download) نصب و اجرا کن.
۲. ترمینال را در پوشه پروژه باز کن.
۳. اجرا کن:

```bash
chmod +x scripts/setup-macos.sh
./scripts/setup-macos.sh
```

اسکریپت Qwen3 1.7B و Qwen2.5-Coder 1.5B را دریافت می‌کند و سه مدل محلی Bermooda را ایجاد می‌کند. حجم پایه‌ها روی‌هم حدود ۲٫۴ گیگابایت است، به‌علاوه فضای برنامه و cache.

### Windows 10/11

۱. Ollama را از [صفحه رسمی دانلود](https://ollama.com/download) نصب و اجرا کن.
۲. PowerShell را در پوشه پروژه باز کن و اجرا کن:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\scripts\setup-windows.ps1
```

برای بررسی:

```bash
ollama list
```
باید `bermooda-hi`، `bermooda-code` و `bermooda-ask` را ببینی.

## موتور تصویر محلی (Bermooda Picture)

تولید تصویر جدا از Ollama است و به ComfyUI و checkpoint نیاز دارد:

۱. ComfyUI را از [مخزن رسمی](https://github.com/comfyanonymous/ComfyUI) نصب کن.
۲. یک checkpoint سازگار با workflow قرار بده. workflow فعلی برای این نام تنظیم شده است:

`ComfyUI/models/checkpoints/v1-5-pruned-emaonly.safetensors`

منبع مدل و مجوزش: [Stable Diffusion v1.5 model card](https://huggingface.co/stable-diffusion-v1-5/stable-diffusion-v1-5) (CreativeML OpenRAIL-M؛ شرایط استفاده را مطالعه کن).
۳. ComfyUI را در حالت محلی اجرا کن:

```bash
python main.py --listen 127.0.0.1 --port 8188
```

۴. برنامه Bermooda را باز کن و «بررسی دوباره» را بزن. `local/image/workflow-api.json` از طریق API استاندارد ComfyUI برای ساخت تصویر استفاده می‌شود.

**نیاز سخت‌افزاری تصویر:** مدل SD 1.5 حدود چند گیگابایت فایل وزن دارد و تولید تصویر به حافظه و پردازنده گرافیکی مناسب نیاز دارد. روی مک‌بوک ایر Intel با ۸ گیگابایت RAM اجرای قابل‌اتکا/سریع تصویرساز تضمین نمی‌شود؛ ممکن است بسیار کند باشد یا با کمبود حافظه متوقف شود. در آن دستگاه فعلاً روی موتورهای متنی کوچک آزمایش کن یا ComfyUI را روی رایانه قوی‌تر خودت اجرا کن.

## اجرای برنامه

```bash
npm ci
npm start
```

تست‌ها:

```bash
npm test
```

## اندروید: محدودیت مهم نسخه فعلی

در نسخه اندروید، inference مستقیم داخل خود گوشی هنوز پیاده‌سازی نشده است. اپ اندروید می‌تواند به رایانه‌ای که Ollama/ComfyUI روی آن اجرا می‌شود در همان شبکه Wi-Fi متصل شود، اما این نیازمند تنظیم IP میزبان، مجازکردن origin محلی در Ollama/ComfyUI و دسترسی شبکه است. از بازکردن این سرویس‌ها روی اینترنت عمومی خودداری کن؛ Ollama محلی به‌طور پیش‌فرض سازوکار احراز هویت ندارد.

در رایانه میزبان، Ollama را طوری اجرا کن که فقط روی شبکه خصوصی در دسترس باشد. در macOS پس از بستن Ollama از منوی نوار بالا، در Terminal اجرا کن: `launchctl setenv OLLAMA_HOST "0.0.0.0:11434"` و `launchctl setenv OLLAMA_ORIGINS "http://localhost"`، سپس `open -a Ollama`. در Windows، در PowerShell اجرا کن: `[Environment]::SetEnvironmentVariable("OLLAMA_HOST","0.0.0.0:11434","User")` و `[Environment]::SetEnvironmentVariable("OLLAMA_ORIGINS","http://localhost","User")`، سپس Ollama را کاملاً ببند و دوباره باز کن. در Windows Firewall فقط دسترسی Private network را مجاز کن.

در تنظیمات برمودا، نشانی میزبان را وارد کن، مثلاً `http://192.168.1.20:11434` و برای ComfyUI `http://192.168.1.20:8188`. برای اینکه گوشی در شبکه محلی به Ollama دسترسی داشته باشد، Ollama باید با `OLLAMA_HOST=0.0.0.0:11434` اجرا شود و origin برنامه در `OLLAMA_ORIGINS` مجاز باشد؛ راهنمای رسمی متغیرها در [FAQ Ollama](https://docs.ollama.com/faq) آمده است. ComfyUI را برای دسترسی LAN با `python main.py --listen 0.0.0.0 --port 8188 --enable-cors-header http://localhost` اجرا کن. CORS باز برای همه originها را فعال نکن. فقط در شبکه خصوصی و مورد اعتماد استفاده کن و پورت‌ها را به اینترنت عمومی فوروارد نکن. نسخه دسکتاپ از پل IPC امن استفاده می‌کند و نیازی به بازکردن پورت روی شبکه ندارد.

## وضعیت و صداقت فنی

- اپ برای موتورهای متنی کلید API نمی‌خواهد و از API محلی Ollama استفاده می‌کند.
- برمودا پیکچر از سرویس ابری تصویر استفاده نمی‌کند؛ به ComfyUI و فایل مدل محلی نیاز دارد.
- لینک‌های منابع Ask صرفاً منابع مرجع‌اند؛ PDFها به شکل خودکار دانلود یا به مدل تزریق نمی‌شوند. برای تطبیق دقیق، فایل/متن جزوه را در گفتگو به مدل بده.
- این مدل‌ها اندازه کوچک و مصرف حافظه پایین‌تری دارند و از نظر توانایی با مدل‌های ابری بزرگ یکسان نیستند. خروجی آموزشی و علمی را بازبینی کن.
- مدل‌های پایه و مجوزها: [Qwen3 1.7B](https://ollama.com/library/qwen3:1.7b)، [Qwen2.5-Coder 1.5B](https://ollama.com/library/qwen2.5-coder:1.5b)، [Ollama API](https://docs.ollama.com/api/introduction)، [ComfyUI](https://github.com/comfyanonymous/ComfyUI).
