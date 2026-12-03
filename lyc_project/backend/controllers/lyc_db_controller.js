/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-19 | 大模型：DeepSeek-V4.1-Flash
 * 说明：数据库连接测试控制器（MVC 中的 Controller）
 */
const lyc_mysql = require('mysql2/promise');
const lyc_response = require('../utils/lyc_response');

// POST /api/db-test 使用页面传入的账号密码尝试连接 MySQL
async function lyc_test_database(lyc_req, lyc_res) {
  const lyc_user = lyc_req.body.user || process.env.DB_USER;
  const lyc_password = lyc_req.body.password || process.env.DB_PASSWORD;
  const lyc_host = process.env.DB_HOST || 'localhost';

  if (!lyc_user || !lyc_password) {
    return lyc_res.json(lyc_response.lyc_fail(1001, '用户名或密码不能为空'));
  }

  let lyc_connection = null;
  try {
    lyc_connection = await lyc_mysql.createConnection({
      host: lyc_host,
      port: 3306,
      user: lyc_user,
      password: lyc_password,
      connectTimeout: 5000
    });

    const [lyc_rows] = await lyc_connection.query('SELECT VERSION() AS lyc_version, NOW() AS lyc_now');
    const lyc_version = lyc_rows[0].lyc_version;

    console.log('[lyc_db_test] 连接成功：', lyc_user, '@', lyc_host, '版本', lyc_version);
    return lyc_res.json(
      lyc_response.lyc_success(
        {
          version: lyc_version,
          host: lyc_host,
          user: lyc_user,
          serverTime: lyc_rows[0].lyc_now
        },
        '数据库连接成功'
      )
    );
  } catch (lyc_err) {
    console.error('[lyc_db_test] 连接失败：', lyc_err.message);
    return lyc_res.json(lyc_response.lyc_fail(1002, `数据库连接失败：${lyc_err.message}`));
  } finally {
    if (lyc_connection) {
      await lyc_connection.end();
    }
  }
}

module.exports = { lyc_test_database };
