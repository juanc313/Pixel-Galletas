const Producto = require("../models/Producto");
const errorInterno = require("../util/errorInterno");

const { validar, esquemas } = require("../validacion/esquemas");

// Las reglas del precio y del inventario están en src/validacion/esquemas.js.
// Inventario: "" o null = sin control (se hornea bajo pedido), 0 = agotado,
// N = unidades. Si cantidad_disponible no viene (por ejemplo, una edición que
// solo cambia el precio), el inventario no se toca.

class ProductoController {
  static async crear(req, res) {
    try {
      const revisado = validar(esquemas.saborNuevo, req.body);
      if (revisado.error) return res.status(400).json({ error: revisado.error });
      const { nombre_sabor, descripcion, precio_venta, cantidad_disponible } = revisado.datos;
      const nuevoProducto = await Producto.crear({
        nombre_sabor, descripcion, precio_venta, cantidad_disponible: cantidad_disponible ?? null,
      });
      return res.status(201).json(nuevoProducto);
    } catch (error) {
      // Dos sabores no pueden llamarse igual (UNIQUE en la base de datos).
      if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ error: "Ya existe un sabor con ese nombre" });
      return errorInterno(res, "Error al crear producto", error);
    }
  }

  static async listar(req, res) {
    try {
      const productos = await Producto.listarTodos();
      return res.json(productos);
    } catch (error) {
      return errorInterno(res, "Error al listar productos", error);
    }
  }

  static async obtener(req, res) {
    try {
      const producto = await Producto.buscarPorId(req.params.id);
      if (!producto) return res.status(404).json({ error: "Producto no encontrado" });
      return res.json(producto);
    } catch (error) {
      return errorInterno(res, "Error al consultar producto", error);
    }
  }

  static async actualizar(req, res) {
    try {
      const existente = await Producto.buscarPorId(req.params.id);
      if (!existente) return res.status(404).json({ error: "Producto no encontrado" });
      const revisado = validar(esquemas.edicionSabor, req.body);
      if (revisado.error) return res.status(400).json({ error: revisado.error });
      const actualizado = await Producto.actualizar(req.params.id, revisado.datos);
      // El inventario va en su propia consulta: así una edición del precio no
      // borra las unidades que el obrador tenía contadas.
      if (revisado.datos.cantidad_disponible !== undefined) {
        return res.json(await Producto.actualizarDisponibilidad(req.params.id, revisado.datos.cantidad_disponible));
      }
      return res.json(actualizado);
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ error: "Ya existe un sabor con ese nombre" });
      return errorInterno(res, "Error al actualizar producto", error);
    }
  }

  static async eliminar(req, res) {
    try {
      const eliminado = await Producto.eliminar(req.params.id);
      if (!eliminado) return res.status(404).json({ error: "Producto no encontrado" });
      return res.json({ mensaje: "Producto eliminado correctamente" });
    } catch (error) {
      return errorInterno(res, "Error al eliminar producto", error);
    }
  }
}

module.exports = ProductoController;