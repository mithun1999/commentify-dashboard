/**
 * Test-only page for e2e/scroll-lock.spec.ts.
 *
 * It renders the signed-in shell with the real pieces that matter for page
 * scrolling: the app stylesheet, SidebarProvider, the `#content` classes,
 * Header/Main and the Radix Select and DropdownMenu the dashboard uses. Data
 * fetching and auth are left out, so the test needs no backend.
 *
 *   ?page=list  — a long list with a "Rows per page" Select and a row menu
 *   ?page=fixed — a `<Main fixed>` page that scrolls inside the main area
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/index.css'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Sidebar, SidebarContent, SidebarProvider } from '@/components/ui/sidebar'
import { contentLayoutClassName } from '@/components/layout/content-layout'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'

const page = new URLSearchParams(window.location.search).get('page') ?? 'list'

function RowMenu({ index }: { index: number }) {
  return (
    <DropdownMenu modal>
      <DropdownMenuTrigger asChild>
        <Button variant='outline' size='sm' data-testid={`row-menu-${index}`}>
          Actions
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>Edit</DropdownMenuItem>
        <DropdownMenuItem>Delete</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function ListPage() {
  return (
    <>
      <Header />
      <Main>
        <h1 className='text-2xl font-bold'>Queue</h1>
        <ul>
          {Array.from({ length: 60 }, (_, i) => (
            <li key={i} className='flex h-14 items-center justify-between border-b'>
              <span>Comment {i + 1}</span>
              <RowMenu index={i} />
            </li>
          ))}
        </ul>
        <div className='flex items-center gap-2 py-4'>
          <p className='text-sm font-medium'>Rows per page</p>
          <Select defaultValue='10'>
            <SelectTrigger className='h-8 w-[70px]' data-testid='rows-per-page'>
              <SelectValue placeholder='10' />
            </SelectTrigger>
            <SelectContent side='top'>
              {[10, 20, 30, 40, 50].map((n) => (
                <SelectItem key={n} value={`${n}`}>
                  {n}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Main>
    </>
  )
}

function FixedPage() {
  return (
    <>
      <Header fixed />
      <Main fixed>
        <div data-testid='fixed-scroller' className='grow overflow-y-auto'>
          {Array.from({ length: 80 }, (_, i) => (
            <p key={i} className='h-12'>
              Message {i + 1}
            </p>
          ))}
        </div>
        <div className='flex gap-2 border-t pt-2'>
          <RowMenu index={0} />
        </div>
      </Main>
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SidebarProvider defaultOpen>
      <Sidebar collapsible='icon' variant='floating'>
        <SidebarContent />
      </Sidebar>
      <div id='content' className={contentLayoutClassName}>
        {page === 'fixed' ? <FixedPage /> : <ListPage />}
      </div>
    </SidebarProvider>
  </StrictMode>
)
