# 《物語手帳》聯機後端：PocketBase 官方二進位 + 本專案的 migrations / hooks
# PocketBase 沒有官方 Docker 映像，此處依官方 going-to-production 範例自建，並校驗 sha256。
FROM alpine:3.20

ARG PB_VERSION=0.43.1
ARG PB_SHA256=1e36956cd0bffa047fc62974cb42d190964eb33658952c9dbf9bd3aa3d5b3d2f

RUN apk add --no-cache ca-certificates unzip wget \
 && wget -q -O /tmp/pb.zip "https://ganigeorgiev.com/meta/pocketbase/pocketbase/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_linux_amd64.zip" \
 && echo "${PB_SHA256}  /tmp/pb.zip" | sha256sum -c - \
 && unzip -q /tmp/pb.zip -d /pb \
 && rm /tmp/pb.zip

COPY pb_migrations /pb/pb_migrations
COPY pb_hooks /pb/pb_hooks
# 執行身份由 compose 的 user: 指定（主機上資料目錄的擁有者），程式檔須對任何使用者可讀
RUN chmod -R a+rX /pb/pb_migrations /pb/pb_hooks && chmod a+rx /pb/pocketbase

# 未指定 user: 時的預設：不以 root 執行
USER 10001:10001
EXPOSE 8090

# --origins 只放行前端網域（跨網域請求白名單）；由 compose 傳入
CMD ["sh", "-c", "exec /pb/pocketbase serve --http=0.0.0.0:8090 --dir=/pb/pb_data --migrationsDir=/pb/pb_migrations --hooksDir=/pb/pb_hooks --origins=\"${TECHOU_ORIGINS}\""]
