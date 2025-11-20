"use client"

import { useEffect, useState } from "react"
import { io, type Socket } from "socket.io-client"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Clock, Hash, ChefHat } from "lucide-react"

interface OrderItem {
  menuId: string
  nombre: string
  precio: number
  cantidad: number
  subtotal: number
  _id: string
}

interface Order {
  _id: string
  items: OrderItem[]
  total: number
  estado: string
  numero: number
  active: string
  fecha: string
  createdAt: string
  updatedAt: string
}

export default function KitchenDisplay() {
  const [orders, setOrders] = useState<Order[]>([])
  const [socket, setSocket] = useState<Socket | null>(null)
  const [connectionStatus, setConnectionStatus] = useState<"connecting" | "connected" | "disconnected">("connecting")

  useEffect(() => {
    // Conectar a Socket.IO
    const socketInstance = io("http://localhost:3010", {
      transports: ["websocket", "polling"],
    })

    socketInstance.on("connect", () => {
      console.log("[v0] Socket connected")
      setConnectionStatus("connected")
    })

    socketInstance.on("disconnect", () => {
      console.log("[v0] Socket disconnected")
      setConnectionStatus("disconnected")
    })

    // Escuchar nuevas órdenes
    socketInstance.on("new_order", (newOrder: Order) => {
      console.log("[v0] New order received:", newOrder)
      setOrders((prevOrders) => [newOrder, ...prevOrders])
    })

    setSocket(socketInstance)

    // Cargar órdenes iniciales desde el API
    fetch("http://localhost:3010/api/orders")
      .then((res) => res.json())
      .then((response) => {
        if (response.data) {
          console.log("[v0] Initial orders loaded:", response.data.length)
          setOrders(response.data)
        }
      })
      .catch((error) => {
        console.error("[v0] Error loading orders:", error)
      })

    return () => {
      socketInstance.disconnect()
    }
  }, [])

  const getStatusColor = (estado: string) => {
    switch (estado?.toLowerCase()) {
      case "pendiente":
        return "bg-warning text-warning-foreground"
      case "en preparacion":
      case "preparando":
        return "bg-info text-info-foreground"
      case "completado":
      case "listo":
        return "bg-success text-success-foreground"
      default:
        return "bg-muted text-muted-foreground"
    }
  }

  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleTimeString("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const getElapsedTime = (dateString: string) => {
    const now = new Date()
    const orderTime = new Date(dateString)
    const diff = Math.floor((now.getTime() - orderTime.getTime()) / 1000 / 60)
    return diff
  }

  return (
    <div className="min-h-screen bg-background p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="bg-primary p-3 rounded-lg">
              <ChefHat className="h-8 w-8 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-4xl font-bold text-foreground">Pantalla de Cocina</h1>
              <p className="text-muted-foreground text-lg">Órdenes en tiempo real</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div
                className={`h-3 w-3 rounded-full ${
                  connectionStatus === "connected"
                    ? "bg-success animate-pulse"
                    : connectionStatus === "connecting"
                      ? "bg-warning animate-pulse"
                      : "bg-destructive"
                }`}
              />
              <span className="text-sm font-medium">
                {connectionStatus === "connected"
                  ? "Conectado"
                  : connectionStatus === "connecting"
                    ? "Conectando..."
                    : "Desconectado"}
              </span>
            </div>
            <Badge variant="secondary" className="text-lg px-4 py-2">
              {orders.length} {orders.length === 1 ? "Orden" : "Órdenes"}
            </Badge>
          </div>
        </div>
      </div>

      {/* Orders Grid */}
      {orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-96 text-center">
          <ChefHat className="h-24 w-24 text-muted-foreground/50 mb-4" />
          <p className="text-2xl font-medium text-muted-foreground">Esperando órdenes...</p>
          <p className="text-muted-foreground mt-2">Las nuevas órdenes aparecerán aquí automáticamente</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {orders.map((order) => (
            <Card key={order?.numero} className="p-6 hover:shadow-lg transition-shadow border-2">
              {/* Order Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Hash className="h-5 w-5 text-muted-foreground" />
                  <span className="text-3xl font-bold text-foreground">{order?.numero}</span>
                </div>
                <Badge className={getStatusColor(order?.estado)}>{order?.estado}</Badge>
              </div>

              {/* Time Info */}
              <div className="flex items-center gap-2 mb-4 text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span className="text-sm">{formatTime(order?.fecha)}</span>
                <span className="text-sm font-medium">• Hace {getElapsedTime(order?.fecha)} min</span>
              </div>

              {/* Order Items */}
              <div className="space-y-3 mb-4">
                {order?.items?.map((item) => (
                  <div key={item?._id} className="flex justify-between items-start bg-muted/50 p-3 rounded-lg">
                    <div className="flex-1">
                      <p className="font-semibold text-foreground">{item?.nombre}</p>
                      <p className="text-sm text-muted-foreground">${item?.precio?.toFixed(2)}</p>
                    </div>
                    <div className="text-right">
                      <Badge variant="outline" className="font-bold">
                        x{item.cantidad}
                      </Badge>
                      <p className="text-sm font-medium mt-1">${item?.subtotal?.toFixed(2)}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Total */}
              <div className="pt-4 border-t border-border">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-lg text-foreground">Total:</span>
                  <span className="font-bold text-2xl text-primary">${order?.total?.toFixed(2)}</span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
