const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');

// --- INCIDENTES ---
router.get('/incidentes', async (req, res, next) => {
  try {
    const { estado, activo_id } = req.query;
    let query = supabase
      .from('incidentes')
      .select('*')
      .order('created_at', { ascending: false });

    if (estado) query = query.eq('estado', estado);
    if (activo_id) query = query.eq('activo_id', activo_id);

    const { data, error } = await query;
    if (error) return res.status(400).json({ error: error.message });
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/incidentes', async (req, res, next) => {
  try {
    const { activo_id, asignacion_id, reportado_por, tipo, descripcion } = req.body;
    if (!activo_id || !reportado_por || !tipo || !descripcion) {
      return res.status(400).json({
        error: 'activo_id, reportado_por, tipo y descripcion son obligatorios'
      });
    }

    const { data, error } = await supabase
      .from('incidentes')
      .insert({
        activo_id,
        asignacion_id: asignacion_id || null,
        reportado_por,
        tipo,
        descripcion
      })
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

router.patch('/incidentes/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { estado } = req.body;
    const { data, error } = await supabase
      .from('incidentes')
      .update({ estado })
      .eq('id', id)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
});

// --- MENSAJES ---
router.get('/mensajes', async (req, res, next) => {
  try {
    const { licencia_id, destinatario_id, leido } = req.query;
    let query = supabase
      .from('mensajes')
      .select('*')
      .order('fecha', { ascending: false });

    if (licencia_id) query = query.eq('licencia_id', licencia_id);
    if (destinatario_id) query = query.eq('destinatario_id', destinatario_id);
    if (leido !== undefined) query = query.eq('leido', leido === 'true');

    const { data, error } = await query;
    if (error) return res.status(400).json({ error: error.message });
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/mensajes', async (req, res, next) => {
  try {
    const { licencia_id, remitente_id, destinatario_id, activo_id, texto } = req.body;
    if (!licencia_id || !remitente_id || !texto) {
      return res.status(400).json({
        error: 'licencia_id, remitente_id y texto son obligatorios'
      });
    }

    const { data, error } = await supabase
      .from('mensajes')
      .insert({
        licencia_id,
        remitente_id,
        destinatario_id: destinatario_id || null,
        activo_id: activo_id || null,
        texto
      })
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

router.patch('/mensajes/:id/leer', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase
      .from('mensajes')
      .update({ leido: true })
      .eq('id', id)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
});

// --- NOTIFICACIONES ---
router.get('/notificaciones', async (req, res, next) => {
  try {
    const { usuario_id, leida } = req.query;
    let query = supabase
      .from('notificaciones')
      .select('*')
      .order('fecha', { ascending: false });

    if (usuario_id) query = query.eq('usuario_id', usuario_id);
    if (leida !== undefined) query = query.eq('leida', leida === 'true');

    const { data, error } = await query;
    if (error) return res.status(400).json({ error: error.message });
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/notificaciones', async (req, res, next) => {
  try {
    const { usuario_id, tipo, contenido } = req.body;
    if (!usuario_id || !tipo || !contenido) {
      return res.status(400).json({
        error: 'usuario_id, tipo y contenido son obligatorios'
      });
    }

    const { data, error } = await supabase
      .from('notificaciones')
      .insert({ usuario_id, tipo, contenido })
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

router.patch('/notificaciones/:id/leer', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase
      .from('notificaciones')
      .update({ leida: true })
      .eq('id', id)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
});

// --- DISPOSITIVOS ---
router.post('/dispositivos', async (req, res, next) => {
  try {
    const { usuario_id, push_token, plataforma } = req.body;
    if (!usuario_id || !push_token || !plataforma) {
      return res.status(400).json({
        error: 'usuario_id, push_token y plataforma son obligatorios'
      });
    }

    const { data, error } = await supabase
      .from('dispositivos')
      .upsert(
        {
          usuario_id,
          push_token,
          plataforma,
          ultimo_acceso: new Date().toISOString()
        },
        { onConflict: 'push_token' }
      )
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

module.exports = router;