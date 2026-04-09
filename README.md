# X Clone with ScyllaDB
Öğrenci: Mehmet Taha Ayhan
Okul No: 23080410025

## 1. Proje Açıklaması
Bu proje, arka planda ScyllaDB kullanarak geliştirilmiş, basit ve ölçeklenebilir bir X (Twitter) klonudur. Projenin Node.js tabanlı REST API'sı bulunmaktadır; Query-Driven şema mimarisi (Timeline, Hashtag Bucketing özellikleri), Denormalizasyon (fanout-on-write), Counter tabloları gibi gelişmiş wide-column store teknikleri sergilemektedir. 

## 2. Hızlı Başlangıç
```bash
git clone <repo_url>
cd xclone-scylla
docker compose up -d --build
# ScyllaDB'nin ve uygulamanın tamamen hazır olması yaklaşık 60 saniye sürebilir.
curl http://localhost:3000/health
```

## 3. API Endpoint Listesi

- `POST /register`: Yeni kullanıcı kaydı. Body: `{"username": "test", "display_name": "Test"}`
- `GET /users/:username`: Kullanıcı bilgilerini listeleme.
- `POST /tweets`: Tweet atma. Body: `{"user_id": "<uuid>", "content": "hello #scylla"}`
- `GET /users/:username/tweets`: Sadece kullanıcının attığı tweet'ler (cursor pagination ile `?cursor=X&limit=20`)
- `GET /timeline/:user_id`: Takip edilen kişilerin gönderilerinden oluşan ana akış.
- `POST /follow`: Kullanıcı takibi. Body: `{"follower_id": "<id>", "followee_id": "<id>"}`
- `POST /tweets/:tweet_id/like`: Tweet beğenme.
- `GET /tweets/:tweet_id/likes`: Like sayısını listeleme.
- `POST /tweets/:id/reply`: Gönderiye yorum ekleme.
- `GET /tweets/:id/replies`: Gönderinin yorumlarını listeleme.
- `GET /tweets/all`: Global "For You" akışı için tüm tweetlerin listesi.
- `GET /hashtags/:tag`: Bugünün tag'ine göre tweetleri çekme (`?date=YYYY-MM-DD` de destekler).

## 4. ScyllaDB Şema Açıklaması

1. `users`: Temel profil bilgileri.
2. `users_by_username`: Kullanıcıları username üzerinden benzersiz yaparak `user_id` getirme aracı.
3. `tweets_by_user`: Bir kullanıcının attığı kendi tweetlerini listelemek için tasarlandı. `tweet_id` CLUSTERING ORDER DESC ile ters sıralı olarak barındırır.
4. `home_timeline`: Fanout-on-write modeliyle tasarlanmıştır. JOIN işlemi yapılmaması için author bilgileri denormalize olarak yanlarında saklanır. 
5. `following` & `followers`: Klasik ilişkisel grafları tutmak için iki farklı tablodur.
6. `tweets_by_hashtag`: Hot partition riskini önlemek için Date Bucketing desenine göre (`hashtag` ve `bucket`) tasarlanmıştır.
7. `tweet_likes`: Atomik okuma/yazma işlemi ve like artırımını Scylla'ya optimize etmek için pure `COUNTER` tipinde ayrı bir tablo oluşturulmuştur.
8. `tweet_replies`: Her tweetin altına gelen yorumların saklandığı, `tweet_id` partition key ve `reply_id` clustering key (DESC) ile tasarlanmış tablodur.

## 5. Mimari Diyagramı

```
[ POST /tweets ] ---> Node.js Backend ---------> (1) tweets_by_user
                                      ---------> (2) followers'ın home_timeline (fanout)
                                      ---------> (3) tweets_by_hashtag (eğer # varsa)
```
