import { useEffect } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/context/ThemeContext";
import { DataProvider } from "@/context/DataContext";
import Layout from "@/components/Layout";
import LockGate from "@/components/LockGate";
import PriceWatcher from "@/components/PriceWatcher";

import Dashboard from "@/pages/Dashboard";
import Portfolio from "@/pages/Portfolio";
import TradeJournal from "@/pages/TradeJournal";
import Tools from "@/pages/Tools";
import Wisdom from "@/pages/Wisdom";
import Academy from "@/pages/Academy";
import Goals from "@/pages/Goals";
import StockAnalyser from "@/pages/StockAnalyser";
import Settings from "@/pages/Settings";

function App() {
  useEffect(() => {
    document.title = "The Investment Terminal";
  }, []);

  return (
    <ThemeProvider>
      <DataProvider>
        <BrowserRouter>
          <LockGate>
            <PriceWatcher />
            <Layout>
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/portfolio" element={<Portfolio />} />
                <Route path="/journal" element={<TradeJournal />} />
                <Route path="/tools" element={<Tools />} />
                <Route path="/wisdom" element={<Wisdom />} />
                <Route path="/academy" element={<Academy />} />
                <Route path="/goals" element={<Goals />} />
                <Route path="/analyse" element={<StockAnalyser />} />
                <Route path="/settings" element={<Settings />} />
              </Routes>
            </Layout>
          </LockGate>
          <Toaster theme="dark" richColors position="bottom-right" />
        </BrowserRouter>
      </DataProvider>
    </ThemeProvider>
  );
}

export default App;
