const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');

// GET /api/asignaciones
router.get('/', async (req, res, next) => {
  try {
    const { estado, activo_id, trabajador_id } = req.query;

    let query = supabase
      .from('asignaciones')
      .select(`
        id, activo_id, trabajador_id, entregado_por, fecha_entrega,
        devolucion_estimada, devolucion_real, estado, created_at,
        activos ( id, nombre, codigo_qr, estado ),
        trabajador:usuarios!asignaciones_trabajador_id_fkey ( id, nombre, correo ),
        programacion_evidencias ( id, frecuencia_horas, proxima_fecha, ultima_recibida ),
        cartas_responsivas ( id, pdf_url, firma, fecha )
      `)
      .order('fecha_entrega', { ascending: false });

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

// POST /api/asignaciones - Crear asignación y opcionalmente programación de evidencias
router.post('/', async (req, res, next) => {
  try {
    const {
      activo_id,
      trabajador_id,
      entregado_por,
      devolucion_estimada,
      frecuencia_horas,
      proxima_fecha
    } = req.body;

    if (!activo_id || !trabajador_id || !entregado_por) {
      return res.status(400).json({
        error: 'activo_id, trabajador_id y entregado_por son obligatorios'
      });
    }

    const { data: asignacion, error } = await supabase
      .from('asignaciones')
      .insert({
        activo_id,
        trabajador_id,
        entregado_por,
        devolucion_estimada: devolucion_estimada || null
      })
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });

    await supabase
      .from('activos')
      .update({ estado: 'asignado' })
      .eq('id', activo_id);

    if (frecuencia_horas && proxima_fecha) {
      await supabase.from('programacion_evidencias').insert({
        asignacion_id: asignacion.id,
        frecuencia_horas,
        proxima_fecha
      });
    }

    res.status(201).json(asignacion);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/asignaciones/:id/devolver - Marcar devolución y liberar activo
router.patch('/:id/devolver', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { estado_activo = 'disponible', devolucion_real } = req.body;

    const { data: asignacion, error } = await supabase
      .from('asignaciones')
      .update({
        estado: 'devuelta',
        devolucion_real: devolucion_real || new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });

    await supabase
      .from('activos')
      .update({ estado: estado_activo })
      .eq('id', asignacion.activo_id);

    res.status(200).json(asignacion);
  } catch (err) {
    next(err);
  }
});

// POST /api/asignaciones/:id/carta - Subir PDF de carta responsiva al bucket "cartas"
router.post('/:id/carta', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { nombre_archivo, archivo_base64, firma } = req.body;

    if (!nombre_archivo || !archivo_base64) {
      return res.status(400).json({
        error: 'nombre_archivo y archivo_base64 son obligatorios'
      });
    }

    const buffer = Buffer.from(archivo_base64, 'base64');
    const rutaStorage = `${id}/${Date.now()}-${nombre_archivo}`;

    const { error: uploadError } = await supabase.storage
      .from('cartas')
      .upload(rutaStorage, buffer, {
        contentType: 'application/pdf',
        upsert: false
      });

    if (uploadError) return res.status(400).json({ error: uploadError.message });

    const { data: urlData } = supabase.storage
      .from('cartas')
      .getPublicUrl(rutaStorage);

    const { data: carta, error: cartaError } = await supabase
      .from('cartas_responsivas')
      .insert({
        asignacion_id: id,
        pdf_url: urlData.publicUrl,
        firma: firma || null
      })
      .select()
      .single();

    if (cartaError) return res.status(400).json({ error: cartaError.message });
    res.status(201).json(carta);
  } catch (err) {
    next(err);
  }
});

module.exports = router;