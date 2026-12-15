"use client"

import { useState } from "react"

import { PageHeader } from "@/components/shared/page-header"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { UpgradeOffersManager } from "./upgrade-offers-manager"
import { OrdersTable } from "./orders-table"
import { PlansEditor } from "./plans-editor"
import { RevenueOverview } from "./revenue-overview"

export function MonetizationView() {
  const [tab, setTab] = useState("overview")
  return (
    <div className="space-y-4">
      <PageHeader
        title="Monetização"
        description="Receita, assinantes, planos, promoções de upgrade e pedidos. O acesso de cada assunto, evento e desafio é definido nos próprios formulários."
      />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="overview">Visão geral</TabsTrigger>
          <TabsTrigger value="plans">Planos</TabsTrigger>
          <TabsTrigger value="offers">Promoções de upgrade</TabsTrigger>
          <TabsTrigger value="orders">Pedidos</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="mt-4">
          <RevenueOverview />
        </TabsContent>
        <TabsContent value="plans" className="mt-4">
          <PlansEditor />
        </TabsContent>
        <TabsContent value="offers" className="mt-4">
          <UpgradeOffersManager />
        </TabsContent>
        <TabsContent value="orders" className="mt-4">
          <OrdersTable />
        </TabsContent>
      </Tabs>
    </div>
  )
}
