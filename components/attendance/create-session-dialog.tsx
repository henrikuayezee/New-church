'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CalendarDays, Loader2 } from 'lucide-react';
import { CreateAttendanceSessionRequest, ApiResponse, AttendanceSession } from '@/types';

const createSessionSchema = z.object({
  date: z.string().min(1, 'Date is required'),
  sessionName: z.string().min(1, 'Session name is required').max(100, 'Session name must be less than 100 characters'),
  group: z.string().optional(),
});

type CreateSessionFormData = z.infer<typeof createSessionSchema>;

interface CreateAttendanceSessionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSessionCreated: () => void;
}

const COMMON_SESSION_NAMES = [
  'Sunday Morning Service',
  'Sunday Evening Service',
  'Wednesday Prayer Meeting',
  'Friday Night Service',
  'Youth Service',
  'Bible Study',
  'Prayer Meeting',
  'Special Event',
];

const COMMON_GROUPS = [
  'Main Congregation',
  'Youth',
  'Children',
  'Choir',
  'Ushers',
  'Prayer Team',
  'Bible Study Group',
];

export function CreateAttendanceSessionDialog({
  open,
  onOpenChange,
  onSessionCreated,
}: CreateAttendanceSessionDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<CreateSessionFormData>({
    resolver: zodResolver(createSessionSchema),
    defaultValues: {
      date: new Date().toISOString().split('T')[0],
      sessionName: '',
      group: '',
    },
  });

  const onSubmit = async (data: CreateSessionFormData) => {
    try {
      setIsSubmitting(true);

      const requestData: CreateAttendanceSessionRequest = {
        date: data.date,
        sessionName: data.sessionName,
        group: data.group || undefined,
      };

      const response = await fetch('/api/attendance/sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      });

      const result: ApiResponse<AttendanceSession> = await response.json();

      if (result.success) {
        toast({
          title: 'Success',
          description: 'Attendance session created successfully',
        });
        
        form.reset();
        onSessionCreated();
        onOpenChange(false);
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to create attendance session',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Create session error:', error);
      toast({
        title: 'Error',
        description: 'Failed to create attendance session',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      form.reset();
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5" />
            Create Attendance Session
          </DialogTitle>
          <DialogDescription>
            Create a new attendance session to track member attendance for a specific date and service.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-4">
              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormDescription>
                      Select the date for this attendance session
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="sessionName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Session Name</FormLabel>
                    <FormControl>
                      <div className="space-y-2">
                        <Input
                          placeholder="Enter session name or select from common options"
                          {...field}
                        />
                        <div className="flex flex-wrap gap-1">
                          {COMMON_SESSION_NAMES.map((name) => (
                            <Button
                              key={name}
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => form.setValue('sessionName', name)}
                              className="text-xs h-7"
                            >
                              {name}
                            </Button>
                          ))}
                        </div>
                      </div>
                    </FormControl>
                    <FormDescription>
                      Name of the service or event (e.g., Sunday Morning Service)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="group"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Group (Optional)</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a group or leave blank for all members" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="">All Members</SelectItem>
                        {COMMON_GROUPS.map((group) => (
                          <SelectItem key={group} value={group}>
                            {group}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      Specify a group if this session is for specific members only
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Session
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}