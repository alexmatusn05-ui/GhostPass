const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');

const TIPOS_EVIDENCIA = ['entrega', 'periodica', 'devolucion', 'incidente'];
const BUCKETS_PERMITIDOS = ['evidencias', 'cartas'];

// GET /api/evidencias - Listar evidencias con sus archivos adjuntos
router.get('/', async (req, res, next) => {
  try {
    const { asignacion_id, tipo } = req.query;

    let query = supabase
      .from('evidencias')
      .select(`
        id, asignacion_id, tipo, estado_reportado, comentario,
        latitud, longitud, fecha, created_at,
        evidencias_archivos ( id, url, tipo_mime, created_at )
      `)
      .order('fecha', { ascending: false });

    if (asignacion_id) query = query.eq('asignacion_id', asignacion_id);
    if (tipo) query = query.eq('tipo', tipo);

    const { data, error } = await query;
    if (error) return res.status(400).json({ error: error.message });
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
});

// POST /api/evidencias - Crear evidencia y opcionalmente subir archivo a bucket de Storage
router.post('/', async (req, res, next) => {
  try {
    const {
      asignacion_id,
      tipo,
      estado_reportado,
      comentario,
      latitud,
      longitud,
      bucket = 'evidencias',
      nombre_archivo,
      tipo_mime,
      archivo_base64
    } = req.body;

    if (!asignacion_id || !TIPOS_EVIDENCIA.includes(tipo)) {
      return res.status(400).json({
        error: 'asignacion_id y tipo válido (entrega, periodica, devolucion, incidente) son obligatorios'
      });
    }

    const { data: evidencia, error: evError } = await supabase
      .from('evidencias')
      .insert({
        asignacion_id,
        tipo,
        estado_reportado: estado_reportado || null,
        comentario: comentario || null,
        latitud: latitud !== undefined ? latitud : null,
        longitud: longitud !== undefined ? longitud : null
      })
      .select()
      .single();

    if (evError) return res.status(400).json({ error: evError.message });

    let archivoGuardado = null;

    if (archivo_base64 && nombre_archivo && tipo_mime) {
      if (!BUCKETS_PERMITIDOS.includes(bucket)) {
        return res.status(400).json({ error: 'Bucket no permitido' });
      }

      const buffer = Buffer.from(archivo_base64, 'base64');
      const rutaStorage = `${asignacion_id}/${evidencia.id}-${Date.now()}-${nombre_archivo}`;

      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(rutaStorage, buffer, {
          contentType: tipo_mime,
          upsert: false
        });

      if (uploadError) {
        return res.status(400).json({ error: uploadError.message });
      }

      const { data: urlData } = supabase.storage
        .from(bucket)
        .getPublicUrl(rutaStorage);

      const { data: archivoRow, error: archError } = await supabase
        .from('evidencias_archivos')
        .insert({
          evidencia_id: evidencia.id,
          url: urlData.publicUrl,
          tipo_mime
        })
        .select()
        .single();

      if (archError) return res.status(400).json({ error: archError.message });
      archivoGuardado = archivoRow;
    }

    res.status(201).json({
      ...evidencia,
      archivo: archivoGuardado
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;