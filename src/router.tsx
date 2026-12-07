import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from './layout/AppShell';
import { Contracts } from './pages/admin/Contracts';
import { ContractDetail } from './pages/admin/ContractDetail';
import { PoGrn } from './pages/admin/PoGrn';
import { Rules } from './pages/admin/Rules';
import { Sources } from './pages/admin/Sources';
import { InvoiceDetail } from './pages/analyst/InvoiceDetail';
import { Queue } from './pages/analyst/Queue';
import { Landing } from './pages/Landing';
import { ExceptionCase } from './pages/manager/ExceptionCase';
import { Exceptions } from './pages/manager/Exceptions';
import { Insights } from './pages/manager/Insights';
import { Payables } from './pages/manager/Payables';
import { NotFound } from './pages/NotFound';

export const router = createBrowserRouter([
  { path: '/', element: <Landing /> },
  {
    element: <AppShell />,
    children: [
      { path: '/admin', element: <Navigate to="/admin/sources" replace /> },
      { path: '/admin/sources', element: <Sources /> },
      { path: '/admin/contracts', element: <Contracts /> },
      { path: '/admin/contracts/:id', element: <ContractDetail /> },
      { path: '/admin/po-grn', element: <PoGrn /> },
      { path: '/admin/rules', element: <Rules /> },
      { path: '/analyst', element: <Navigate to="/analyst/queue?tab=needs_action" replace /> },
      { path: '/analyst/queue', element: <Queue /> },
      { path: '/analyst/invoice/:id', element: <InvoiceDetail /> },
      { path: '/manager', element: <Navigate to="/manager/exceptions" replace /> },
      { path: '/manager/exceptions', element: <Exceptions /> },
      { path: '/manager/exceptions/:id', element: <ExceptionCase /> },
      { path: '/manager/payables', element: <Payables /> },
      { path: '/manager/insights', element: <Insights /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);
