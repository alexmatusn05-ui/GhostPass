const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth.routes');
const licenciasRoutes = require('./routes/licencias.routes');
const usuariosRoutes = require('./routes/usuarios.routes');
const activosRoutes = require('./routes/activos.routes');
const categoriasRoutes = require('./routes/categorias.routes');
const solicitudesRoutes = require('./routes/solicitudes.routes');
const asignacionesRoutes = require('./routes/asignaciones.routes');
const evidenciasRoutes = require('./routes/evidencias.routes');
const comunicacionRoutes = require('./routes/comunicacion.routes');
const controlRoutes = require('./routes/control.routes');

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/', (req, res) => {
  res.status(200).json({ ok: true, message: 'GhostPass API funcionando' });
});

app.use('/api/auth', authRoutes);
app.use('/api/licencias', licenciasRoutes);
app.use('/api/usuarios', usuariosRoutes);
app.use('/api/activos', activosRoutes);
app.use('/api/categorias-activo', categoriasRoutes);
app.use('/api/solicitudes', solicitudesRoutes);
app.use('/api/asignaciones', asignacionesRoutes);
app.use('/api/evidencias', evidenciasRoutes);
app.use('/api', comunicacionRoutes);
app.use('/api', controlRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

module.exports = app;