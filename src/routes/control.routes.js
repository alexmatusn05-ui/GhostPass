const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');

// --- CATEGORÍAS DE ACTIVO ---
router.get('/categorias', async (req, res, next) => {
  try {
    const { licencia_id } = req.query;
    let query = supabase
      .from('categorias_activo')
      .select('*')
      .order('nombre', { ascending: true });

    if (licencia_id) query = query.eq('licencia_id', licencia_id);

    const { data, error } = await query;
    if (error) return res.status(400).json({ error: error.message });
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/categorias', async (req, res, next) => {
  try {
    const { licencia_id, nombre } = req.body;
    if (!licencia_id || !nombre) {
      return res.status(400).json({ error: 'licencia_id y nombre son obligatorios' });
    }

    const { data, error } = await supabase
      .from('categorias_activo')
      .insert({ licencia_id, nombre: nombre.trim() })
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

// --- BITÁCORA DE AUDITORÍA (SOLO LECTURA Y REGISTRO) ---
router.get('/bitacora', async (req, res, next) => {
  try {
    const { licencia_id, entidad, entidad_id } = req.query;
    let query = supabase
      .from('bitacora_auditoria')
      .select('*')
      .order('fecha', { ascending: false });

    if (licencia_id) query = query.eq('licencia_id', licencia_id);
    if (entidad) query = query.eq('entidad', entidad);
    if (entidad_id) query = query.eq('entidad_id', entidad_id);

    const { data, error } = await query;
    if (error) return res.status(400).json({ error: error.message });
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/bitacora', async (req, res, next) => {
  try {
    const { licencia_id, usuario_id, accion, entidad, entidad_id, datos } = req.body;
    if (!licencia_id || !accion || !entidad) {
      return res.status(400).json({
        error: 'licencia_id, accion y entidad son obligatorios'
      });
    }

    const ip =
      req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
      req.socket?.remoteAddress ||
      null;

    const { data, error } = await supabase
      .from('bitacora_auditoria')
      .insert({
        licencia_id,
        usuario_id: usuario_id || null,
        accion,
        entidad,
        entidad_id: entidad_id || null,
        datos: datos || null,
        ip
      })
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

module.exports = router;