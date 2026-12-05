const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const router = express.Router();
const supabase = require('../config/supabase');

const JWT_SECRET = process.env.JWT_SECRET;

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

// POST /api/auth/login - Valida credenciales, rol por plataforma y crea sesión
router.post('/login', async (req, res, next) => {
  try {
    const { correo, password, plataforma = 'movil', dispositivo_id } = req.body;

    if (!correo || !password || !['web', 'movil'].includes(plataforma)) {
      return res.status(400).json({
        error: 'correo, password y plataforma válida (web o movil) son obligatorios'
      });
    }

    const { data: usuario, error } = await supabase
      .from('usuarios')
      .select('id, licencia_id, nombre, correo, password_hash, rol, activo, licencias ( id, estado, fecha_fin )')
      .eq('correo', correo.trim().toLowerCase())
      .single();

    if (error || !usuario) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    if (!usuario.activo) {
      return res.status(403).json({ error: 'Usuario desactivado' });
    }

    if (usuario.licencias?.estado !== 'activa') {
      return res.status(403).json({ error: 'La licencia no se encuentra activa' });
    }

    const accesoWebPermitido = ['admin', 'supervisor'].includes(usuario.rol);
    if (plataforma === 'web' && !accesoWebPermitido) {
      return res.status(403).json({
        error: 'El rol trabajador solo tiene permitido el acceso desde la app móvil'
      });
    }

    const passwordValida = await bcrypt.compare(password, usuario.password_hash);
    if (!passwordValida) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const accessToken = jwt.sign(
      {
        sub: usuario.id,
        licencia_id: usuario.licencia_id,
        rol: usuario.rol,
        plataforma
      },
      JWT_SECRET,
      { expiresIn: '12h' }
    );

    const refreshToken = crypto.randomBytes(40).toString('hex');
    const expiraEn = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    await supabase.from('sesiones').insert({
      usuario_id: usuario.id,
      dispositivo_id: dispositivo_id || null,
      token_hash: hashToken(refreshToken),
      expira_en: expiraEn
    });

    res.status(200).json({
      access_token: accessToken,
      refresh_token: refreshToken,
      usuario: {
        id: usuario.id,
        licencia_id: usuario.licencia_id,
        nombre: usuario.nombre,
        correo: usuario.correo,
        rol: usuario.rol,
        plataforma
      }
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/logout - Revoca la sesión por refresh_token
router.post('/logout', async (req, res, next) => {
  try {
    const { refresh_token } = req.body;
    if (!refresh_token) {
      return res.status(400).json({ error: 'refresh_token es obligatorio' });
    }

    const { error } = await supabase
      .from('sesiones')
      .update({ revocado: true })
      .eq('token_hash', hashToken(refresh_token));

    if (error) return res.status(400).json({ error: error.message });
    res.status(200).json({ ok: true, message: 'Sesión cerrada' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;