const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');

const ESTADOS_SOLICITUD = ['pendiente', 'aprobada', 'rechazada', 'cancelada'];

// GET /api/solicitudes - Listar solicitudes (filtrable por estado, activo_id o trabajador_id)
router.get('/', async (req, res, next) => {
  try {
    const { estado, activo_id, trabajador_id } = req.query;

    let query = supabase
      .from('solicitudes')
      .select(`
        id, activo_id, trabajador_id, motivo, estado, resuelta_por, fecha, created_at,
        activos ( id, nombre, codigo_qr, estado ),
        trabajador:usuarios!solicitudes_trabajador_id_fkey ( id, nombre, correo, rol ),
        resolutor:usuarios!solicitudes_resuelta_por_fkey ( id, nombre, rol )
      `)
      .order('fecha', { ascending: false });

    if (estado) query = query.eq('estado', estado);
    if (activo_id) query = query.eq('activo_id', activo_id);
    if (trabajador_id) query = query.eq('trabajador_id', trabajador_id);

    const { data, error } = await query;
    if (error) return res.status(400).json({ error: error.message });
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
});

// POST /api/solicitudes - Crear solicitud de activo
router.post('/', async (req, res, next) => {
  try {
    const { activo_id, trabajador_id, motivo } = req.body;

    if (!activo_id || !trabajador_id) {
      return res.status(400).json({
        error: 'activo_id y trabajador_id son obligatorios'
      });
    }

    const { data, error } = await supabase
      .from('solicitudes')
      .insert({
        activo_id,
        trabajador_id,
        motivo: motivo || null
      })
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/solicitudes/:id/resolver - Aprobar, rechazar o cancelar una solicitud
router.patch('/:id/resolver', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { estado, resuelta_por } = req.body;

    if (!estado || !ESTADOS_SOLICITUD.includes(estado) || estado === 'pendiente') {
      return res.status(400).json({
        error: 'estado debe ser aprobada, rechazada o cancelada'
      });
    }

    const { data, error } = await supabase
      .from('solicitudes')
      .update({
        estado,
        resuelta_por: resuelta_por || null
      })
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