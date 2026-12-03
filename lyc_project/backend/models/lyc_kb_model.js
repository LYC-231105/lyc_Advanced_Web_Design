/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-23 | 大模型：DeepSeek-V4.1-Flash
 * 说明：知识库数据模型（MVC 中的 Model），管理 lyc_kb_file 与 lyc_kb_chunk 两张表
 */
const { lyc_pool } = require('../config/lyc_db');

// 查询知识库文件清单（含分片数）
async function lyc_list_files() {
  const lyc_sql = `
    SELECT
      id,
      name,
      ext,
      size,
      char_count,
      chunk_count,
      DATE_FORMAT(create_time, '%Y-%m-%d %H:%i') AS create_time
    FROM lyc_kb_file
    ORDER BY id DESC
  `;
  const [lyc_rows] = await lyc_pool.query(lyc_sql);
  return lyc_rows;
}

async function lyc_find_file_by_name(lyc_name) {
  const [lyc_rows] = await lyc_pool.query('SELECT id, name FROM lyc_kb_file WHERE name = ? LIMIT 1', [lyc_name]);
  return lyc_rows[0] || null;
}

/**
 * 保存文件与分片（同一事务）
 * @param {Object} lyc_file { name, ext, size, char_count, chunk_count }
 * @param {Array<string>} lyc_chunks 文本分片
 */
async function lyc_save_file(lyc_file, lyc_chunks) {
  const lyc_conn = await lyc_pool.getConnection();

  try {
    await lyc_conn.beginTransaction();

    const [lyc_result] = await lyc_conn.query(
      'INSERT INTO lyc_kb_file (name, ext, size, char_count, chunk_count) VALUES (?, ?, ?, ?, ?)',
      [lyc_file.name, lyc_file.ext, lyc_file.size, lyc_file.char_count, lyc_file.chunk_count]
    );

    const lyc_file_id = lyc_result.insertId;

    for (let lyc_i = 0; lyc_i < lyc_chunks.length; lyc_i++) {
      await lyc_conn.query('INSERT INTO lyc_kb_chunk (file_id, seq, content) VALUES (?, ?, ?)', [
        lyc_file_id,
        lyc_i + 1,
        lyc_chunks[lyc_i]
      ]);
    }

    await lyc_conn.commit();
    return { id: lyc_file_id, chunk_count: lyc_chunks.length };
  } catch (lyc_err) {
    await lyc_conn.rollback();
    throw lyc_err;
  } finally {
    lyc_conn.release();
  }
}

// 删除文件及其全部片段（同一事务）
async function lyc_delete_file(lyc_id) {
  const lyc_conn = await lyc_pool.getConnection();

  try {
    await lyc_conn.beginTransaction();
    const [lyc_rows] = await lyc_conn.query('SELECT id, name FROM lyc_kb_file WHERE id = ?', [lyc_id]);

    if (!lyc_rows.length) {
      await lyc_conn.rollback();
      return null;
    }

    await lyc_conn.query('DELETE FROM lyc_kb_chunk WHERE file_id = ?', [lyc_id]);
    await lyc_conn.query('DELETE FROM lyc_kb_file WHERE id = ?', [lyc_id]);
    await lyc_conn.commit();

    return lyc_rows[0];
  } catch (lyc_err) {
    await lyc_conn.rollback();
    throw lyc_err;
  } finally {
    lyc_conn.release();
  }
}

// 取出全部片段（带文件名），供关键词检索
async function lyc_get_all_chunks() {
  const lyc_sql = `
    SELECT
      c.id,
      c.file_id,
      c.seq,
      c.content,
      f.name AS file_name
    FROM lyc_kb_chunk c
    INNER JOIN lyc_kb_file f ON f.id = c.file_id
    ORDER BY c.file_id ASC, c.seq ASC
  `;
  const [lyc_rows] = await lyc_pool.query(lyc_sql);
  return lyc_rows;
}

async function lyc_count_files() {
  const [lyc_rows] = await lyc_pool.query('SELECT COUNT(*) AS lyc_total, COALESCE(SUM(chunk_count), 0) AS lyc_chunks FROM lyc_kb_file');
  return lyc_rows[0];
}

module.exports = {
  lyc_list_files,
  lyc_find_file_by_name,
  lyc_save_file,
  lyc_delete_file,
  lyc_get_all_chunks,
  lyc_count_files
};
