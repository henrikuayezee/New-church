import { LoadingSpinner } from './loading-spinner';
import { Card, CardContent, CardHeader } from './card';
import { Skeleton } from './skeleton';

// Full page loading
export function PageLoading({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <LoadingSpinner size="lg" className="mx-auto mb-4" />
        <p className="text-lg font-medium text-muted-foreground">{message}</p>
      </div>
    </div>
  );
}

// Section loading
export function SectionLoading({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className="flex min-h-[200px] items-center justify-center">
      <div className="text-center">
        <LoadingSpinner className="mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">{message}</p>
      </div>
    </div>
  );
}

// Button loading state
export function ButtonLoading({ children, loading = false }: { 
  children: React.ReactNode; 
  loading?: boolean; 
}) {
  return (
    <>
      {loading && <LoadingSpinner size="sm" className="mr-2" />}
      {children}
    </>
  );
}

// Card loading state
export function CardLoading({ title }: { title?: string }) {
  return (
    <Card>
      <CardHeader>
        {title ? (
          <Skeleton className="h-6 w-32" />
        ) : (
          <Skeleton className="h-4 w-24" />
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
      </CardContent>
    </Card>
  );
}

// Empty state component
export function EmptyState({ 
  title, 
  description, 
  action,
  icon: Icon 
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  icon?: React.ElementType;
}) {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center text-center">
      {Icon && (
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
          <Icon className="h-8 w-8 text-muted-foreground" />
        </div>
      )}
      <h3 className="text-lg font-semibold">{title}</h3>
      {description && (
        <p className="mt-2 text-sm text-muted-foreground max-w-sm">
          {description}
        </p>
      )}
      {action && (
        <div className="mt-6">
          {action}
        </div>
      )}
    </div>
  );
}