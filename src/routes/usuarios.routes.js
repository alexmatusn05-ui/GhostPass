const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();
const supabase = require('../config/supabase');

const CAMPOS_SEGUROS = 'id, licencia_id, nombre, correo, rol, activo, created_at, updated_at';

// GET /api/usuarios - Listar usuarios (filtrable por licencia_id)
router.get('/', async (req, res, next) => {
  try {
    const { licencia_id } = req.query;

    let query = supabase
      .from('usuarios')
      .select(CAMPOS_SEGUROS)
      .order('created_at', { ascending: false });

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

// POST /api/usuarios - Crear usuario
router.post('/', async (req, res, next) => {
  try {
    const { licencia_id, nombre, correo, password, rol, activo } = req.body;

    if (!licencia_id || !nombre || !correo || !password) {
      return res.status(400).json({
        error: 'licencia_id, nombre, correo y password son obligatorios'
      });
    }

    const password_hash = await bcrypt.hash(password, 10);

    const { data, error } = await supabase
      .from('usuarios')
      .insert({
        licencia_id,
        nombre,
        correo: correo.trim().toLowerCase(),
        password_hash,
        ...(rol ? { rol } : {}),
        ...(typeof activo === 'boolean' ? { activo } : {})
      })
      .select(CAMPOS_SEGUROS)
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/usuarios/:id - Editar correo, contraseña o estado activo/rol
router.patch('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { nombre, correo, password, rol, activo } = req.body;

    const updates = {};
    if (nombre !== undefined) updates.nombre = nombre;
    if (correo !== undefined) updates.correo = correo.trim().toLowerCase();
    if (rol !== undefined) updates.rol = rol;
    if (typeof activo === 'boolean') updates.activo = activo;
    if (password) updates.password_hash = await bcrypt.hash(password, 10);

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'No se enviaron campos para actualizar' });
    }

    const { data, error } = await supabase
      .from('usuarios')
      .update(updates)
      .eq('id', id)
      .select(CAMPOS_SEGUROS)
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
});

// POST /api/usuarios/validar-acceso - Verifica rol según plataforma (web o movil)
router.post('/validar-acceso', async (req, res, next) => {
  try {
    const { usuario_id, plataforma } = req.body;

    if (!usuario_id || !['web', 'movil'].includes(plataforma)) {
      return res.status(400).json({
        error: 'usuario_id y plataforma (web o movil) son obligatorios'
      });
    }

    const { data: usuario, error } = await supabase
      .from('usuarios')
      .select('id, licencia_id, nombre, correo, rol, activo')
      .eq('id', usuario_id)
      .single();

    if (error || !usuario) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    if (!usuario.activo) {
      return res.status(403).json({ permitido: false, error: 'Usuario inactivo' });
    }

    // Trabajador: solo móvil; admin / supervisor: web y móvil
    const permitido =
      plataforma === 'movil' ||
      (plataforma === 'web' && ['admin', 'supervisor'].includes(usuario.rol));

    if (!permitido) {
      return res.status(403).json({
        permitido: false,
        error: 'El rol trabajador no tiene acceso a la aplicación web'
      });
    }

    res.status(200).json({ permitido: true, usuario });
  } catch (err) {
    next(err);
  }
});

module.exports = router;