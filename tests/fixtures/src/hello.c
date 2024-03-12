#include <stdio.h>

static const char greeting[] = "Hello from an ELF file";
int counter = 3;
int uninitialized;

static void say(const char *text)
{
    puts(text);
}

int main(void)
{
    for (int i = 0; i < counter; i++)
        say(greeting);
    uninitialized = counter;
    return 0;
}
