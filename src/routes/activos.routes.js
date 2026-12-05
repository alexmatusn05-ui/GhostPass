const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');

const ESTADOS_VALIDOS = [
  'disponible',
  'asignado',
  'mantenimiento',
  'danado',
  'perdido',
  'baja'
];

// GET /api/activos - Listar activos (opcionalmente excluyendo 'baja' con ocultar_baja=true)
router.get('/', async (req, res, next) => {
  try {
    const { licencia_id, estado, categoria_id, codigo_qr, ocultar_baja } = req.query;

    let query = supabase
      .from('activos')
      .select(`
        id, licencia_id, categoria_id, codigo_qr, nombre,
        numero_serie, valor, ubicacion, estado, created_at, updated_at,
        categorias_activo ( id, nombre )
      `)
      .order('created_at', { ascending: false });

    if (licencia_id) query = query.eq('licencia_id', licencia_id);
    if (estado) query = query.eq('estado', estado);
    if (categoria_id) query = query.eq('categoria_id', categoria_id);
    if (codigo_qr) query = query.eq('codigo_qr', codigo_qr);
    if (ocultar_baja === 'true') query = query.neq('estado', 'baja');

    const { data, error } = await query;
    if (error) return res.status(400).json({ error: error.message });
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
});

// GET /api/activos/:id - Obtener un activo por ID
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from('activos')
      .select(`
        id, licencia_id, categoria_id, codigo_qr, nombre,
        numero_serie, valor, ubicacion, estado, created_at, updated_at,
        categorias_activo ( id, nombre )
      `)
      .eq('id', id)
      .single();

    if (error) return res.status(404).json({ error: 'Activo no encontrado' });
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
});

// POST /api/activos - Agregar nuevo activo
router.post('/', async (req, res, next) => {
  try {
    const {
      licencia_id,
      categoria_id,
      codigo_qr,
      nombre,
      numero_serie,
      valor,
      ubicacion,
      estado
    } = req.body;

    if (!licencia_id || !codigo_qr || !nombre) {
      return res.status(400).json({
        error: 'licencia_id, codigo_qr y nombre son obligatorios'
      });
    }

    if (estado && !ESTADOS_VALIDOS.includes(estado)) {
      return res.status(400).json({ error: 'Estado de activo no válido' });
    }

    const { data, error } = await supabase
      .from('activos')
      .insert({
        licencia_id,
        categoria_id: categoria_id || null,
        codigo_qr: codigo_qr.trim(),
        nombre: nombre.trim(),
        numero_serie: numero_serie || null,
        valor: valor !== undefined ? valor : null,
        ubicacion: ubicacion || null,
        ...(estado ? { estado } : {})
      })
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/activos/:id - Editar o desactivar/ocultar activo
router.patch('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      categoria_id,
      codigo_qr,
      nombre,
      numero_serie,
      valor,
      ubicacion,
      estado
    } = req.body;

    if (estado && !ESTADOS_VALIDOS.includes(estado)) {
      return res.status(400).json({ error: 'Estado de activo no válido' });
    }

    const updates = {};
    if (categoria_id !== undefined) updates.categoria_id = categoria_id;
    if (codigo_qr !== undefined) updates.codigo_qr = codigo_qr.trim();
    if (nombre !== undefined) updates.nombre = nombre.trim();
    if (numero_serie !== undefined) updates.numero_serie = numero_serie;
    if (valor !== undefined) updates.valor = valor;
    if (ubicacion !== undefined) updates.ubicacion = ubicacion;
    if (estado !== undefined) updates.estado = estado;

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'No se enviaron campos para actualizar' });
    }

    const { data, error } = await supabase
      .from('activos')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
});

module.exports = router;