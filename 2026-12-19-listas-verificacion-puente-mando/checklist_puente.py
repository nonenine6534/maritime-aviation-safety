"""
Listas de verificación de seguridad para puente de mando.

Ayuda a evitar accidentes por omisión (salir de puerto sin comprobar
gobierno, propulsión, luces, comunicaciones o equipos de seguridad)
obligando a completar los ítems críticos antes de autorizar la salida.

Uso rápido:
    python3 checklist_puente.py          # demo con datos de ejemplo
    python3 -m unittest -v               # pruebas automáticas
"""

from dataclasses import dataclass, field


@dataclass
class Item:
    """Un punto de comprobación de una lista."""

    codigo: str
    descripcion: str
    critico: bool = False
    hecho: bool = False
    responsable: str = ""


@dataclass
class ListaVerificacion:
    """Una lista de una fase del viaje (salida, navegación, llegada...)."""

    fase: str
    items: list = field(default_factory=list)

    def agregar(self, codigo, descripcion, critico=False):
        if any(i.codigo == codigo for i in self.items):
            raise ValueError(f"Código duplicado en la lista: {codigo}")
        self.items.append(Item(codigo, descripcion, critico))
        return self

    def _buscar(self, codigo):
        for item in self.items:
            if item.codigo == codigo:
                return item
        raise KeyError(f"Ítem no encontrado: {codigo}")

    def completar(self, codigo, responsable=""):
        item = self._buscar(codigo)
        item.hecho = True
        item.responsable = responsable
        return item

    def desmarcar(self, codigo):
        item = self._buscar(codigo)
        item.hecho = False
        item.responsable = ""
        return item

    def pendientes(self):
        return [i for i in self.items if not i.hecho]

    def pendientes_criticos(self):
        return [i for i in self.pendientes() if i.critico]

    def porcentaje(self):
        if not self.items:
            return 100.0
        hechos = sum(1 for i in self.items if i.hecho)
        return round(100.0 * hechos / len(self.items), 1)

    def lista_para_operar(self):
        """True solo si no queda ningún ítem crítico sin comprobar."""
        return not self.pendientes_criticos()

    def informe(self):
        lineas = [
            f"== {self.fase} — {self.porcentaje()}% completado ==",
        ]
        for item in self.items:
            marca = "[x]" if item.hecho else "[ ]"
            etiqueta = " CRÍTICO" if item.critico and not item.hecho else ""
            quien = f" ({item.responsable})" if item.hecho and item.responsable else ""
            lineas.append(f"{marca} {item.codigo}: {item.descripcion}{etiqueta}{quien}")
        if self.lista_para_operar():
            lineas.append("RESULTADO: sin críticos pendientes, se puede operar.")
        else:
            codigos = ", ".join(i.codigo for i in self.pendientes_criticos())
            lineas.append(f"RESULTADO: NO operar, críticos pendientes: {codigos}")
        return "\n".join(lineas)


def lista_salida_puerto():
    """Lista de ejemplo: salida de puerto (prácticas tipo ISM/SOLAS)."""
    lista = ListaVerificacion("Salida de puerto")
    lista.agregar("GOB-01", "Gobierno comprobado (timón a babor y estribor)", critico=True)
    lista.agregar("PRO-01", "Propulsión probada avante y atrás", critico=True)
    lista.agregar("NAV-01", "Radar, GPS y carta electrónica operativos", critico=True)
    lista.agregar("COM-01", "VHF probado en canal 16 y canal de trabajo", critico=True)
    lista.agregar("LUC-01", "Luces de navegación encendidas y visibles")
    lista.agregar("SEG-01", "Chalecos y botes salvavidas accesibles", critico=True)
    lista.agregar("MET-01", "Parte meteorológico revisado")
    lista.agregar("TRI-01", "Tripulación completa y roles asignados", critico=True)
    return lista


def lista_llegada_puerto():
    """Lista de ejemplo: llegada a puerto."""
    lista = ListaVerificacion("Llegada a puerto")
    lista.agregar("PRO-02", "Máquina en listo para maniobra", critico=True)
    lista.agregar("FON-01", "Anclas listas para fondear", critico=True)
    lista.agregar("AMR-01", "Cabos de amarre preparados en proa y popa")
    lista.agregar("COM-02", "Contacto con práctico y torre de control", critico=True)
    lista.agregar("REM-01", "Remolcadores confirmados si se requieren")
    return lista


def demo():
    salida = lista_salida_puerto()
    # La tripulación completa casi todo, pero olvida probar el VHF.
    for codigo in ["GOB-01", "PRO-01", "NAV-01", "LUC-01", "SEG-01", "MET-01", "TRI-01"]:
        salida.completar(codigo, responsable="Oficial de guardia")
    print(salida.informe())
    print()
    print("Se prueba el VHF y se marca el ítem que faltaba...")
    salida.completar("COM-01", responsable="Capitán")
    print(salida.informe())
    print()
    llegada = lista_llegada_puerto()
    for codigo in ["PRO-02", "FON-01", "AMR-01", "COM-02", "REM-01"]:
        llegada.completar(codigo, responsable="Oficial de guardia")
    print(llegada.informe())


if __name__ == "__main__":
    demo()
