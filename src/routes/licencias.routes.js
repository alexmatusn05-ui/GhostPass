const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');

// GET /api/licencias - Listar licencias
router.get('/', async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('licencias')
      .select('id, empresa, plan, fecha_inicio, fecha_fin, estado, created_at')
      .order('created_at', { ascending: false });

    if (error) return res.status(400).json({ error: error.message });
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
});

// GET /api/licencias/:id - Obtener una licencia por ID
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from('licencias')
      .select('id, empresa, plan, fecha_inicio, fecha_fin, estado, created_at, updated_at')
      .eq('id', id)
      .single();

    if (error) return res.status(404).json({ error: 'Licencia no encontrada' });
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
});

// POST /api/licencias - Crear nueva licencia
router.post('/', async (req, res, next) => {
  try {
    const { empresa, plan, fecha_inicio, fecha_fin, estado } = req.body;

    if (!empresa || !plan || !fecha_inicio || !fecha_fin) {
      return res.status(400).json({
        error: 'empresa, plan, fecha_inicio y fecha_fin son obligatorios'
      });
    }

    const payload = {
      empresa,
      plan,
      fecha_inicio,
      fecha_fin,
      ...(estado ? { estado } : {})
    };

    const { data, error } = await supabase
      .from('licencias')
      .insert(payload)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

module.exports = router;