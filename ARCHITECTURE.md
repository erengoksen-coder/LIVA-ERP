# Liva ERP - Master Blueprint (Antigravity Core)

Liva ERP için "Antigravity" felsefesine uygun (yüksek performans, düşük gecikme, minimum kaynak kullanımı), Go ve PostgreSQL tabanlı teknik yapılandırma oluşturulmuştur.

## 1. Domain Odaklı Tasarım (DDD)
Sistem 3 temel domain etrafında izole edilmiş temiz bir yapıya ("Clean Architecture") sahip olacak şekilde tasarlanmıştır:

| Domain | Sorumluluk | Veri Odakları |
| :--- | :--- | :--- |
| **Stok/Malzeme Yönetimi** | Kumaş, sünger, ahşap, cıvata gibi ham maddelerin giriş-çıkış (FIFO) ve minimum stok seviyesi denetimi. | `materials`, `stock_movements` |
| **Üretim Reçetesi (BOM)** | Hangi koltuk modeline ne kadar sarfiyat yapılacağının tanımlanması ve üretim maliyetlerinin ön hesaplaması. | `products`, `bill_of_materials` |
| **Sipariş & Sevkiyat** | Müşteriden gelen siparişlerin durumu, üretim bandına aktarılması ve lojistik aşaması. | `orders`, `shipments` |

---

## 2. PostgreSQL Veritabanı Şeması
Bağlantı modeli olarak yüksek okuma potansiyeline uygun indekslenmiş bir SQL şeması tasarlandı:
`backend/db/migrations/000001_init_schema.up.sql` dizinine aşağıdaki ilişkiler eklendi:

1. `products`
2. `materials`
3. `bill_of_materials`
4. `production_batches`

Antigravity performansı için yabancı anahtarlara (`product_id`, `status`) sorgu bazlı B-Tree indekslemesi yapılmıştır.

---

## 3. Go (Fiber) Clean Architecture İskeleti

Sistem `c:\liva-erp\backend` içerisine modüler bir mikro hizmet veya monolotik yapıya evrilebilecek standart bir *Folder Layout* ile eklendi:
* `cmd/server/main.go`: Fiber sunucusu başlangıç noktası (Prefork yapılandırmasına hazır).
* `internal/domain/models.go`: Uygulamanın çekirdek veri ve arayüz sözleşmeleri.
* `internal/usecase/production_uc.go`: `CalculateProduction` vb. iş mantıkları.
* `internal/delivery/http/...`: Fiber Route ve Controller yapısı.

---

## 4. Reçete (BOM) & Üretim Hesaplama Mantığı

Bir koltuk modeli üretim aşamasına girdiğinde **Atomik** bir Transaction (İşlem) ile tüm kontroller yapılır:
1. `BOM` verisi çekilir (Örn: "Chester Koltuk" için -> 3m kumaş, 2 adet 30 density sünger).
2. Üretilecek adet (Örn: 50) ile çarpılıp toplam gereksinim bulunur (150m Kumaş, 100 adet sünger).
3. Veritabanında `materials` tablosundaki stok yeterliliği kontrol edilir. Eksik varsa işlem kopar ve uyarı döner.
4. Yeterliyse stok düşürülür ve `production_batches` (Üretim Partisi) tablosuna `status='PLANNED'` olarak eklenti yapılır.

*İlgili kod `internal/usecase/production_uc.go` dizininde Go mantığı ile kodlanmıştır.*

---

## 5. IoT Entegrasyon ve Ölçeklenebilirlik (Antigravity Yaklaşımı)

İmalathanedeki sensörlerden (örneğin CNC kesim masalarından veya dikiş makinesi sayaçlarından) anlık veriler geleceği için klasik REST API darboğaz yaratacaktır.

1. **Fiber WebSockets / gRPC:** Üretim hattından gelen sinyaller milisaniyelik gecikmeyle arka plana aktarılmalıdır. Go Fiber'ın dâhili WebSocket soket yönetimini kullanarak anlık (Event-Driven) pingler alınabilir.
2. **Mesaj Kuyruğu (Message Broker):** Eğer dakikada binlerce telemetri (sıcaklık, kesim süresi, arıza) gelecekse, IoT verilerini bir **RabbitMQ** veya **Apache Kafka** (Hafif bir alternatif için **NATS**) broker'ına basıp, Go uygulaması üzerinde "Consumer / Worker" havuzu (goroutine workers) ile işleyip veritabanına toplu halde (`Batch Insert`) yazmalıyız.
3. **Connection Pooling: Node.js vs Go:** "Antigravity" felsefesi uyarınca Go'nun Fiber router'ı ve `pgxpool` (PostgreSQL sürücüsü), Node/Next.js Backend algoritmalarına kıyasla anlık soket yönetiminde sadece ~10-15MB RAM harcayan yüksek I/O kapasitesi sağlayacaktır.
