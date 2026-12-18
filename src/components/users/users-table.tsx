import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDate } from '@/lib/format';
import type { User } from '@/services/users.service';

import { UserStatus } from './user-status';

function roleLabel(user: User): string {
  return user.role === 'ADMIN' ? 'Admin' : 'Usuário';
}

// Tabela a partir de md; no celular, uma lista de cartões, para não rolar
// para o lado.
export function UsersTable({ users }: { users: User[] }) {
  return (
    <>
      <div className="hidden rounded-lg border md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>E-mail</TableHead>
              <TableHead>Papel</TableHead>
              <TableHead>Situação</TableHead>
              <TableHead>Cadastro</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell className="font-medium">{user.name}</TableCell>
                <TableCell className="text-muted-foreground">
                  {user.email}
                </TableCell>
                <TableCell>{roleLabel(user)}</TableCell>
                <TableCell>
                  <UserStatus user={user} />
                </TableCell>
                <TableCell className="text-muted-foreground tabular-nums">
                  {formatDate(user.createdAt)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ul className="flex flex-col gap-3 md:hidden">
        {users.map((user) => (
          <li key={user.id} className="rounded-lg border p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium">{user.name}</p>
                <p className="truncate text-sm text-muted-foreground">
                  {user.email}
                </p>
              </div>
              <UserStatus user={user} />
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              {roleLabel(user)} · desde {formatDate(user.createdAt)}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}
