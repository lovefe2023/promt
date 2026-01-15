部署说明：

1. 将本文件夹（deployment）内的所有文件上传到服务器的某个目录（例如 /var/www/prompt-manager）。
2. 在服务器该目录下运行以下命令安装依赖：
   npm install --production
3. 启动服务：
   node server.js
   或者使用 pm2 后台运行（推荐）：
   pm2 start server.js --name "prompt-manager"
4. 确保服务器防火墙开放了 3000 端口（或其他你在 server.js 中配置的端口）。
