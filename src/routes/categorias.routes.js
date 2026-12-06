const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');

// GET /api/categorias-activo
router.get('/', async (req, res, next) => {
  try {
    const { licencia_id } = req.query;
    let query = supabase
      .from('categorias_activo')
      .select('id, nombre, licencia_id, created_at')
      .order('nombre', { ascending: true });

    if (licencia_id) {
      query = query.eq('licencia_id', licencia_id);
    }

    const { data, error } = await query;
    if (error) return res.status(400).json({ error: error.message });
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
});

// POST /api/categorias-activo
router.post('/', async (req, res, next) => {
  try {
    const { licencia_id, nombre } = req.body;
    const nombreLimpio = String(nombre || '').trim();

    if (!nombreLimpio) {
      return res.status(400).json({ error: 'El nombre de la categoría es obligatorio' });
    }

    const insertData = { nombre: nombreLimpio };
    if (licencia_id) insertData.licencia_id = licencia_id;

    const { data, error } = await supabase
      .from('categorias_activo')
      .insert(insertData)
      .select('id, nombre, licencia_id')
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

module.exports = router;