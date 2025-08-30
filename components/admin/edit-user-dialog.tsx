'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from '@/components/ui/use-toast';
import { Loader2 } from 'lucide-react';
import { UpdateUserRequest, ApiResponse, User } from '@/types';

const updateUserSchema = z.object({
  email: z.string().email('Invalid email format'),
  fullName: z.string().min(2, 'Full name must be at least 2 characters'),
  role: z.enum(['super_admin', 'admin', 'staff', 'viewer']),
  isActive: z.boolean(),
  mustChangePassword: z.boolean(),
});

type UpdateUserFormData = z.infer<typeof updateUserSchema>;

interface EditUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User | null;
  onUserUpdated: () => void;
}

export function EditUserDialog({ open, onOpenChange, user, onUserUpdated }: EditUserDialogProps) {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(false);

  const isSuperAdmin = session?.user?.role === 'super_admin';
  const isEditingOwnProfile = session?.user?.id === user?.id;
  const hasAdminPermissions = session?.user?.permissions?.includes('all') ||
                             session?.user?.permissions?.includes('admin_panel');

  const form = useForm<UpdateUserFormData>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: {
      email: '',
      fullName: '',
      role: 'viewer',
      isActive: true,
      mustChangePassword: false,
    },
  });

  // Update form when user changes
  useEffect(() => {
    if (user) {
      form.reset({
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        isActive: user.isActive,
        mustChangePassword: user.mustChangePassword,
      });
    }
  }, [user, form]);

  const onSubmit = async (data: UpdateUserFormData) => {
    if (!user) return;

    try {
      setLoading(true);

      let updateData: UpdateUserRequest = {};

      // If editing own profile and not admin, only allow email and fullName
      if (isEditingOwnProfile && !hasAdminPermissions) {
        updateData = {
          email: data.email,
          fullName: data.fullName,
        };
      } else {
        // Admin can update all fields
        updateData = {
          email: data.email,
          fullName: data.fullName,
          role: data.role,
          isActive: data.isActive,
          mustChangePassword: data.mustChangePassword,
        };
      }

      const response = await fetch(`/api/users/${user.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      const result: ApiResponse<User> = await response.json();

      if (result.success) {
        toast({
          title: 'Success',
          description: 'User updated successfully',
        });
        onOpenChange(false);
        onUserUpdated();
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to update user',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update user',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit User</DialogTitle>
          <DialogDescription>
            Update user information and permissions.
            {isEditingOwnProfile && !hasAdminPermissions && 
              " You can only edit your email and full name."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fullName">Full Name</Label>
            <Input
              id="fullName"
              {...form.register('fullName')}
              placeholder="Enter full name"
              disabled={loading}
            />
            {form.formState.errors.fullName && (
              <p className="text-sm text-destructive">
                {form.formState.errors.fullName.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              {...form.register('email')}
              placeholder="Enter email address"
              disabled={loading}
            />
            {form.formState.errors.email && (
              <p className="text-sm text-destructive">
                {form.formState.errors.email.message}
              </p>
            )}
          </div>

          {/* Admin-only fields */}
          {hasAdminPermissions && !isEditingOwnProfile && (
            <>
              <div className="space-y-2">
                <Label htmlFor="role">Role</Label>
                <Select
                  value={form.watch('role')}
                  onValueChange={(value: any) => form.setValue('role', value)}
                  disabled={loading || (!isSuperAdmin && user.role === 'super_admin')}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="viewer">Viewer</SelectItem>
                    <SelectItem value="staff">Staff</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                    {isSuperAdmin && (
                      <SelectItem value="super_admin">Super Admin</SelectItem>
                    )}
                  </SelectContent>
                </Select>
                {form.formState.errors.role && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.role.message}
                  </p>
                )}
                {!isSuperAdmin && user.role === 'super_admin' && (
                  <p className="text-sm text-muted-foreground">
                    Only super admins can modify super admin roles
                  </p>
                )}
              </div>

              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="isActive"
                    checked={form.watch('isActive')}
                    onCheckedChange={(checked) => form.setValue('isActive', !!checked)}
                    disabled={loading}
                  />
                  <Label htmlFor="isActive" className="text-sm">
                    User is active
                  </Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="mustChangePassword"
                    checked={form.watch('mustChangePassword')}
                    onCheckedChange={(checked) => form.setValue('mustChangePassword', !!checked)}
                    disabled={loading}
                  />
                  <Label htmlFor="mustChangePassword" className="text-sm">
                    Must change password on next login
                  </Label>
                </div>
              </div>
            </>
          )}

          {/* Read-only fields for own profile */}
          {isEditingOwnProfile && (
            <div className="space-y-4 pt-4 border-t">
              <div className="space-y-2">
                <Label>Username</Label>
                <Input
                  value={user.username}
                  disabled
                  className="bg-muted"
                />
                <p className="text-sm text-muted-foreground">
                  Username cannot be changed
                </p>
              </div>

              <div className="space-y-2">
                <Label>Role</Label>
                <Input
                  value={user.role.replace('_', ' ').toUpperCase()}
                  disabled
                  className="bg-muted"
                />
                <p className="text-sm text-muted-foreground">
                  Contact an administrator to change your role
                </p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Update User
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}